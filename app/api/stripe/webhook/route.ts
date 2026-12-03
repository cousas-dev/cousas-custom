import type Stripe from "stripe";
import { getShippingZones } from "@/lib/content";
import { sendCustomerStatus, sendShopNewOrder } from "@/lib/emails/orders";
import { createPacklinkDraft, packlinkEnabled } from "@/lib/packlink";
import { getOrderFromSession, updateOrderMeta } from "@/lib/shop/orders";
import { releaseReservations } from "@/lib/shop/reservations";
import { adjustStock } from "@/lib/shop/stock";
import { stripe } from "@/lib/stripe";

/**
 * Avisos de Stripe (Stripe → Developers → Webhooks → esta dirección, con los eventos
 * checkout.session.completed, checkout.session.async_payment_succeeded,
 * checkout.session.expired y checkout.session.async_payment_failed).
 *
 * - Pago hecho: resta las unidades vendidas en Sanity, borra la reserva, marca el pedido como
 *   «Procesando» (en el pago de Stripe: no hay base de datos de pedidos, ver lib/shop/orders.ts)
 *   y avisa por correo a la tienda y al cliente.
 * - Pago caducado o fallido: borra la reserva y las piezas vuelven a estar a la venta.
 *
 * Stripe puede repetir un aviso: si el pedido ya está apuntado (metadato stock_done), no se hace
 * nada otra vez.
 */
export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = request.headers.get("stripe-signature");
  if (!secret || !signature) return new Response("Sin firma", { status: 400 });

  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(await request.text(), signature, secret);
  } catch {
    return new Response("Firma no válida", { status: 400 });
  }

  const session = event.data.object as Stripe.Checkout.Session;
  // La cuenta de Stripe puede tener otras tiendas (otros webhooks, otros pagos): solo se atienden
  // los pagos creados por esta web (app/api/checkout pone «items» y «order_number»).
  if (!session.metadata?.items || !session.metadata?.order_number) return Response.json({ received: true, ignored: true });
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    if (session.payment_status === "paid") await completeOrder(session.id);
  } else if (event.type === "checkout.session.expired" || event.type === "checkout.session.async_payment_failed") {
    await releaseReservations(session.id);
  }
  return Response.json({ received: true });
}

async function completeOrder(sessionId: string) {
  const order = await getOrderFromSession(sessionId);
  if (!order) throw new Error(`No se ha podido leer el pago ${sessionId}`); // Stripe lo reintenta
  if (!order.paymentIntentId) return;
  const pi = await stripe().paymentIntents.retrieve(order.paymentIntentId);

  // Cada paso se apunta en el pago al terminarlo. Si el servidor se corta a medias (en Netlify,
  // una función tiene 10 s), Stripe repite el aviso y solo se hace lo que falte, sin repetir nada.

  // 1) Stock, estado y reserva.
  if (!pi.metadata.stock_done) {
    await adjustStock(order.itemKeys, -1);
    // La zona de envío la elige el cliente en el pago: si no es la de su país (p. ej. «España»
    // con una dirección de Francia), se avisa en la nota del pedido para revisarlo.
    const zones = await getShippingZones().catch(() => []);
    const zone = zones.find((z) => z.key === order.shippingZoneKey);
    const country = order.address?.country ?? "";
    const mismatch = zone && country && !zone.countries.includes(country);
    // Con Packlink, el precio se calculó en el carrito con un código postal: si en el pago puso
    // otro (p. ej. de Baleares o Canarias), el envío puede costar distinto.
    const norm = (z: string) => z.replace(/\s+/g, "").toUpperCase();
    const zipChanged = order.quotedZip && order.address?.postalCode && norm(order.quotedZip) !== norm(order.address.postalCode);
    const note = mismatch
      ? `Atención: ha elegido el envío «${zone.name}», pero la dirección es de ${country}. Revisa el importe del envío antes de enviarlo.`
      : zipChanged
        ? `Atención: el envío se calculó para el código postal ${order.quotedZip}, pero la dirección es del ${order.address!.postalCode}. Revisa el precio en Packlink antes de enviarlo.`
        : "";
    if (note) order.note = note;
    await updateOrderMeta(order, { order_status: "paid", stock_done: "1", ...(note ? { note } : {}) });
  }
  await releaseReservations(sessionId);

  // 2) Envío en Packlink PRO, como borrador (si falla, se apunta el error y se reintenta desde el
  //    panel).
  if (packlinkEnabled() && !pi.metadata.packlink_ref && !pi.metadata.packlink_error) {
    try {
      const ref = await createPacklinkDraft(order);
      await updateOrderMeta(order, { packlink_ref: ref, packlink_error: "" });
    } catch (e) {
      console.error("[packlink]", e);
      await updateOrderMeta(order, { packlink_error: String(e instanceof Error ? e.message : e).slice(0, 450) });
    }
  }

  // 3) Correos: se apuntan como enviados después de mandarlos (si fallan, el pedido ya está).
  if (!(pi.metadata.notified ?? "").split(",").includes("paid")) {
    await sendShopNewOrder(order);
    await sendCustomerStatus({ ...order, status: "paid" }, "paid");
    await updateOrderMeta(order, { notified: [...order.notified, "paid"].join(",") });
  }
}
