import { connection } from "next/server";
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";

/**
 * Pedidos: no hay base de datos propia. Cada pedido es un pago de Stripe Checkout, con el cliente,
 * la dirección, las piezas y los importes; el estado, el seguimiento y las notas van en los
 * metadatos del pago (PaymentIntent). Así los datos personales solo están en Stripe.
 * Lo usan «Gracias» (/pedido/gracias), el panel (/admin/pedidos) y los correos.
 */
export type OrderStatus = "pending" | "paid" | "shipped" | "cancelled" | "refunded";
export type Tracking = { carrier: string; number: string; url: string };

export type OrderView = {
  /** Id del pago de Stripe Checkout (cs_…): la dirección del pedido en el panel. */
  id: string;
  number: string;
  paid: boolean;
  status: OrderStatus;
  date: string;
  email: string;
  phone: string;
  firstName: string;
  /** name: la pieza; variant: su color (o ""). */
  items: { id: string; name: string; variant: string; quantity: number; total: number; image: string | null }[];
  /** Lo comprado, «clave:unidades» (para devolver las piezas al stock). */
  itemKeys: string;
  shippingName: string;
  /** Envío con precio de Packlink: servicio y código postal con los que se calculó en el carrito. */
  packlinkService: string;
  quotedZip: string;
  shippingTotal: number;
  /** Descuento de un código promocional del pago (0 si no hay). */
  discountTotal: number;
  total: number;
  refunded: number;
  address: { name: string; line1: string; line2: string; postalCode: string; city: string; state: string; country: string } | null;
  tracking: Tracking;
  /** Estados ya avisados por correo al cliente. */
  notified: string[];
  note: string;
  /** Servicio de Packlink y punto de recogida elegidos en el carrito (vacíos en pedidos muy antiguos). */
  /** Envío creado en Packlink PRO (su referencia), o "". */
  packlinkRef: string;
  /** Último error al crear el envío en Packlink, o "". */
  packlinkError: string;
  /** Eliminado del panel (sigue en Stripe). */
  archived: boolean;
  paymentIntentId: string | null;
  /** El pago en el panel de Stripe (en modo pruebas, la de pruebas). */
  stripeUrl: string;
};

const META_STATUS = new Set(["paid", "shipped", "cancelled", "refunded"]);

/** ¿Es la línea del envío? (producto con metadata kind=shipping; sin expandir, por su nombre). */
function isShippingLine(li: Stripe.LineItem) {
  const product = li.price?.product;
  if (product && typeof product === "object" && "metadata" in product) return product.metadata?.kind === "shipping";
  return (li.description ?? "").startsWith("Envío: ");
}

/** Un pago de Stripe Checkout (con `payment_intent` y, si se pidieron, `line_items`) → pedido. */
export function toOrderView(s: Stripe.Checkout.Session): OrderView {
  const pi = typeof s.payment_intent === "object" ? s.payment_intent : null;
  const piId = typeof s.payment_intent === "string" ? s.payment_intent : (pi?.id ?? null);
  const meta = pi?.metadata ?? {};
  const charge = pi && typeof pi.latest_charge === "object" ? pi.latest_charge : null;
  const refunded = (charge?.amount_refunded ?? 0) / 100;
  const paid = s.payment_status === "paid";
  const status: OrderStatus = META_STATUS.has(meta.order_status)
    ? (meta.order_status as OrderStatus)
    : charge?.refunded
      ? "refunded"
      : paid
        ? "paid"
        : "pending";
  const ship = s.collected_information?.shipping_details ?? null;
  const rate = typeof s.shipping_cost?.shipping_rate === "object" ? s.shipping_cost.shipping_rate : null;
  const name = ship?.name ?? s.customer_details?.name ?? "";
  return {
    id: s.id,
    number: s.metadata?.order_number ?? s.id.slice(-8),
    paid,
    status,
    date: new Date(s.created * 1000).toISOString(),
    email: s.customer_details?.email ?? "",
    phone: s.customer_details?.phone ?? "",
    firstName: name.split(" ")[0] ?? "",
    // Las piezas (sin la línea del envío, que desde que lleva IVA va como una línea más).
    items: (s.line_items?.data ?? []).filter((li) => !isShippingLine(li)).map((li) => {
      const product = li.price?.product;
      const p = product && typeof product === "object" && "images" in product ? product : null;
      const image = p?.images?.[0] ?? null;
      // Nombre y color por separado (app/api/checkout, metadata); pedidos de antes: el nombre de Stripe.
      return {
        id: li.id,
        name: p?.metadata?.name || li.description || "",
        variant: p?.metadata?.variant ?? "",
        quantity: li.quantity ?? 1,
        // Precio de la pieza sin el descuento del código promocional (el descuento va aparte).
        total: (li.amount_subtotal ?? li.amount_total ?? 0) / 100,
        image,
      };
    }),
    itemKeys: s.metadata?.items ?? "",
    // El envío: en la línea propia (con IVA, ver app/api/checkout) o, en pedidos de antes, la tarifa.
    shippingName: s.metadata?.ship_name || rate?.display_name || "",
    packlinkService: s.metadata?.packlink_service ?? "",
    quotedZip: s.metadata?.ship_zip ?? "",
    shippingTotal: s.metadata?.ship_amount ? Number(s.metadata.ship_amount) / 100 : (s.shipping_cost?.amount_total ?? 0) / 100,
    discountTotal: (s.total_details?.amount_discount ?? 0) / 100,
    total: (s.amount_total ?? 0) / 100,
    refunded,
    address: ship?.address
      ? {
          name,
          line1: ship.address.line1 ?? "",
          line2: ship.address.line2 ?? "",
          postalCode: ship.address.postal_code ?? "",
          city: ship.address.city ?? "",
          state: ship.address.state ?? "",
          country: ship.address.country ?? "",
        }
      : null,
    tracking: { carrier: meta.tracking_carrier ?? "", number: meta.tracking_number ?? "", url: meta.tracking_url ?? "" },
    notified: (meta.notified ?? "").split(",").filter(Boolean),
    note: meta.note ?? "",
    packlinkRef: meta.packlink_ref ?? "",
    packlinkError: meta.packlink_error ?? "",
    archived: meta.archived === "1",
    paymentIntentId: piId,
    stripeUrl: `https://dashboard.stripe.com/${s.livemode ? "" : "test/"}${piId ? `payments/${piId}` : `checkout/sessions/${s.id}`}`,
  };
}

/** El pedido de un pago de Stripe por su identificador (cs_…), leído en el momento, o null. */
export async function getOrderFromSession(sessionId: string | undefined): Promise<OrderView | null> {
  if (!sessionId || !/^cs_[A-Za-z0-9_]+$/.test(sessionId)) return null;
  // Cada visita lee el pago en Stripe en el momento (nunca se prerenderiza ni se guarda): el
  // cliente de Stripe usa la hora actual (Date.now) y Next.js lo exige marcado como dinámico.
  await connection();
  try {
    const s = await stripe().checkout.sessions.retrieve(sessionId, {
      expand: ["line_items.data.price.product", "payment_intent.latest_charge", "shipping_cost.shipping_rate"],
    });
    return toOrderView(s);
  } catch (e) {
    console.error("[pedido] No se ha podido leer el pago:", e);
    return null;
  }
}

/**
 * El pedido para la página «Gracias», solo los 3 primeros días: el enlace puede quedar en el
 * historial o compartirse, y lleva el nombre y la dirección. Después, null (texto general).
 */
export async function getRecentOrder(sessionId: string | undefined): Promise<OrderView | null> {
  const order = await getOrderFromSession(sessionId);
  return order && Date.now() - new Date(order.date).getTime() < 3 * 24 * 60 * 60 * 1000 ? order : null;
}

/** Guarda en el pago de Stripe el estado, el seguimiento, la nota… (solo las claves que se pasan). */
export async function updateOrderMeta(order: OrderView, meta: Record<string, string>) {
  if (!order.paymentIntentId) throw new Error("Este pedido no tiene pago en Stripe.");
  await stripe().paymentIntents.update(order.paymentIntentId, { metadata: meta });
}
