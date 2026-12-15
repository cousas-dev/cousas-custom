import { cookies } from "next/headers";
import type Stripe from "stripe";
import { getHome, isDropClosing } from "@/lib/content";
import { getHomeQuote, packlinkEnabled } from "@/lib/packlink";
import { cleanDestination } from "@/lib/shop/destination";
import { siteUrl } from "@/lib/seo";
import { getSellable } from "@/lib/shop/availability";
import { cancelCheckout } from "@/lib/shop/checkout-sessions";
import { stripe, toCents, vatRateId } from "@/lib/stripe";
import { clientIp, createRateLimit } from "@/lib/rate-limit";

/**
 * «Checkout» del carrito lateral: comprueba en Sanity que todo sigue disponible y al precio de
 * ahora y crea el pago en Stripe Checkout. Como en Shopify, no aparta las piezas: siguen a la
 * venta hasta que alguien paga.
 * Devuelve la dirección del pago; el carrito lateral lleva allí al cliente.
 *
 * Al terminar, Stripe avisa a /api/stripe/webhook (pedido en Sanity, stock y correos) y manda al
 * cliente a /pedido/gracias. Si vuelve sin pagar, app/api/checkout/cancel cierra el pago. Si otra
 * persona termina antes de pagar la misma pieza, este pago se cierra en Stripe y ya no se puede
 * pagar (lib/shop/checkout-sessions.ts, closeOutsold).
 */
const STRIPE_MINUTES = 31; // lo que dura el pago en Stripe (pide al menos 30 min)

type Body = {
  items?: { key?: string; quantity?: number }[];
  /** Destino del carrito (país y código postal), para el precio de Packlink. */
  shipping?: { country?: string; zip?: string };
};
const PENDING_COOKIE = "cousas_pago";
// Como mucho 8 pagos por IP cada 10 minutos (cada pago es una llamada a Stripe y a Packlink).
const allow = createRateLimit(8, 10 * 60 * 1000);
const fail = (error: string, status = 400) =>
  Response.json({ error }, { status });

/** Número de pedido corto y legible: año, mes, día y 4 letras (p. ej. 261201-K7QF). */
function orderNumber() {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const rand = Array.from(
    { length: 4 },
    () => abc[Math.floor(Math.random() * abc.length)],
  ).join("");
  return `${ymd}-${rand}`;
}

/*
 * Límite de pagos empezados por dirección IP: 8 cada 10 minutos (en la memoria del servidor).
 */
const RATE_LIMIT = 8;
const RATE_WINDOW = 10 * 60 * 1000;
const recent = new Map<string, number[]>();
function tooMany(ip: string) {
  const now = Date.now();
  const list = (recent.get(ip) ?? []).filter((t) => now - t < RATE_WINDOW);
  if (list.length >= RATE_LIMIT) return true;
  recent.set(ip, [...list, now]);
  if (recent.size > 5000) recent.clear();
  return false;
}
const MAX_LINES = 30; // piezas distintas en un pedido
const MAX_QTY = 20; // unidades de una misma pieza

export async function POST(request: Request) {
  if (!allow(clientIp(request)))
    return fail(
      "Demasiados intentos seguidos. Espera unos minutos y vuelve a probar.",
      429,
    );
  const ip =
    (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() ||
    "local";
  if (tooMany(ip))
    return fail(
      "Has empezado varios pagos seguidos. Espera unos minutos y vuelve a intentarlo.",
      429,
    );

  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return fail("Petición no válida.");
  }
  // Lo que pide el navegador, sin fiarse: claves con su forma («id» o «id~color»), unidades entre
  // 1 y MAX_QTY y, si una pieza viene repetida, sumada en una sola línea (si no, cada línea se
  // compararía por separado con las unidades libres y se podría vender más de lo que hay).
  const merged = new Map<string, number>();
  for (const i of Array.isArray(body.items) ? body.items : []) {
    if (
      typeof i?.key !== "string" ||
      !/^[A-Za-z0-9._-]{1,120}(~[A-Za-z0-9_-]{1,60})?$/.test(i.key)
    )
      continue;
    merged.set(
      i.key,
      (merged.get(i.key) ?? 0) +
        Math.max(1, Math.floor(Number(i.quantity) || 1)),
    );
  }
  const wanted = [...merged].map(([key, quantity]) => ({
    key,
    quantity: Math.min(quantity, MAX_QTY),
  }));
  if (!wanted.length) return fail("Tu carrito está vacío.");
  if (wanted.length > MAX_LINES)
    return fail(`Como mucho ${MAX_LINES} piezas distintas por pedido.`);

  // Con un drop anunciado la tienda está cerrada.
  const home = await getHome().catch(() => null);
  if (home && isDropClosing(home.drop))
    return fail("La tienda está cerrada hasta el próximo drop.");

  // Si este navegador ya tenía un pago a medias (volvió sin pagar, cerró la pestaña…), se cierra:
  // así no quedan dos pagos abiertos del mismo carrito.
  const jar = await cookies();
  const previous = jar.get(PENDING_COOKIE)?.value;
  if (previous && /^cs_[A-Za-z0-9_]{10,200}$/.test(previous)) {
    await cancelCheckout(previous).catch((e) =>
      console.error("[pago] No se ha podido cerrar el pago anterior:", e),
    );
  }

  // Disponibilidad y precios de verdad, en el momento.
  const sellable = await getSellable(wanted.map((w) => w.key));
  for (const w of wanted) {
    const s = sellable.get(w.key);
    if (!s || s.available < w.quantity) {
      const name = s
        ? `${s.name}${s.variantName ? ` (${s.variantName})` : ""}`
        : "Una de las piezas";
      return fail(
        s && s.available > 0
          ? `De «${name}» solo quedan ${s.available}.`
          : `«${name}» ya no está disponible. Quítala del carrito para seguir.`,
        409,
      );
    }
  }

  const lines = wanted.map((w) => ({ ...w, s: sellable.get(w.key)! }));

  const weightKg =
    lines.reduce((n, l) => n + l.s.weight * l.quantity, 0) / 1000;
  const units = lines.map((l) => ({ box: l.s.box, quantity: l.quantity }));

  // Envío con Packlink PRO: el de a domicilio al país y código postal del carrito. El precio se
  // vuelve a pedir aquí (no se fía del navegador) y el pago solo admite direcciones de ese país.
  if (!packlinkEnabled())
    return fail(
      "No se ha podido calcular el envío. Inténtalo de nuevo en unos minutos.",
      503,
    );
  const dest = await cleanDestination(
    body.shipping?.country,
    body.shipping?.zip,
  );
  if (!dest)
    return fail(
      "Revisa el envío: no hacemos envíos a ese país o el código postal no es válido.",
    );
  const quote = await getHomeQuote(
    dest.country,
    dest.zip,
    weightKg,
    units,
  ).catch((e) => {
    console.error("[envío] Packlink no ha dado precio:", e);
    return undefined;
  });
  if (quote === null)
    return fail("No hay envío a ese destino. Escríbenos y lo vemos.", 409);
  if (!quote)
    return fail(
      "No se ha podido calcular el envío. Inténtalo de nuevo en unos minutos.",
      502,
    );
  const ship = { name: `A domicilio · ${quote.carrier}`, price: quote.price };
  const countries = [dest.country];
  const shipMeta: Record<string, string> = {
    packlink_service: quote.serviceId,
    ship_zip: dest.zip,
  };
  // Al pagar, el envío se crea solo en Packlink PRO como borrador (app/api/stripe/webhook).
  const number = orderNumber();
  const expiresAt = Math.floor(Date.now() / 1000) + STRIPE_MINUTES * 60;
  const site = siteUrl();

  // El envío va como una línea más del pedido (no como «opción de envío» de Stripe): así lleva su IVA
  // y la factura de Stripe lo desglosa igual que el de las piezas.
  let session;
  try {
    const vat = [await vatRateId()];
    const shipLine: Stripe.Checkout.SessionCreateParams.LineItem = {
      quantity: 1,
      tax_rates: vat,
      price_data: {
        currency: "eur",
        unit_amount: toCents(ship.price),
        product_data: {
          name: `Envío: ${ship.name}`,
          metadata: { kind: "shipping" },
        },
      },
    };
    session = await stripe().checkout.sessions.create({
      mode: "payment",
      locale: "es",
      currency: "eur",
      line_items: [
        ...lines.map((l) => ({
          quantity: l.quantity,
          // IVA incluido en el precio (21 %): la factura lo desglosa; lo cobrado no cambia.
          tax_rates: vat,
          price_data: {
            currency: "eur",
            unit_amount: toCents(l.s.price),
            product_data: {
              // En Stripe, «Jarrón Eter · Arena»; el nombre y el color también por separado (metadata),
              // para enseñarlos en líneas distintas en «Gracias», los correos y el panel.
              name: l.s.variantName
                ? `${l.s.name} · ${l.s.variantName}`
                : l.s.name,
              images: l.s.imageUrl
                ? [`${l.s.imageUrl}?w=600&fm=jpg&q=85`]
                : undefined,
              metadata: { name: l.s.name, variant: l.s.variantName ?? "" },
            },
          },
        })),
        shipLine,
      ],
      // Solo direcciones del país del carrito.
      shipping_address_collection: {
        allowed_countries:
          countries as Stripe.Checkout.SessionCreateParams.ShippingAddressCollection.AllowedCountry[],
      },
      phone_number_collection: { enabled: true },
      // Campo «Añadir código promocional» en el pago. Los códigos se crean en Stripe (Catálogo de
      // productos → Cupones). Un cupón sin restricciones descuenta también la línea del envío.
      allow_promotion_codes: true,
      expires_at: expiresAt,
      client_reference_id: number,
      metadata: {
        order_number: number,
        ...shipMeta,
        // El envío (nombre e importe en céntimos), para los correos y el panel.
        ship_name: ship.name,
        ship_amount: String(toCents(ship.price)),
        // Lo comprado («clave:unidades», separado por comas), para restar el stock al pagar.
        items: lines.map((l) => `${l.key}:${l.quantity}`).join(","),
        // Resumen para la lista del panel de pedidos (/admin/pedidos).
        summary: lines
          .map(
            (l) =>
              `${l.s.name}${l.s.variantName ? ` (${l.s.variantName})` : ""}${l.quantity > 1 ? ` × ${l.quantity}` : ""}`,
          )
          .join(", ")
          .slice(0, 480),
      },
      payment_intent_data: {
        description: `Pedido ${number}`,
        metadata: { order_number: number },
      },
      // Factura de Stripe de cada compra (se envía al cliente y queda en el panel de Stripe). Solo con
      // STRIPE_INVOICES=1: cuesta un 0,4 % por compra (como mucho 2 $).
      ...(process.env.STRIPE_INVOICES === "1"
        ? {
            invoice_creation: {
              enabled: true,
              invoice_data: {
                description: `Pedido ${number}`,
                metadata: { order_number: number },
              },
            },
          }
        : {}),
      success_url: `${site}/pedido/gracias?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${site}/api/checkout/cancel?session_id={CHECKOUT_SESSION_ID}`,
    });
  } catch (e) {
    console.error("[pago] Stripe no ha creado el pago:", e);
    return fail(
      "No se ha podido iniciar el pago. Inténtalo de nuevo en unos minutos.",
      502,
    );
  }

  // El id del pago, para que el carrito lo cierre si el cliente vuelve atrás sin pagar.
  // Para cerrarlo si vuelve a darle a «Checkout» sin haber pagado (ver arriba).
  jar.set(PENDING_COOKIE, session.id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: (STRIPE_MINUTES + 5) * 60,
  });
  return Response.json({ url: session.url, session: session.id });
}
