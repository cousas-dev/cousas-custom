import type Stripe from "stripe";
import { sendCustomerStatus, sendShopNewOrder } from "@/lib/emails/orders";
import { createPacklinkDraft, packlinkEnabled } from "@/lib/packlink";
import { getOrderFromSession, updateOrderMeta } from "@/lib/shop/orders";
import { closeOutsold } from "@/lib/shop/checkout-sessions";
import { adjustStock, oversold } from "@/lib/shop/stock";
import { stripe } from "@/lib/stripe";

/**
 * Avisos de Stripe (Stripe → Developers → Webhooks → esta dirección, con los eventos
 * checkout.session.completed, checkout.session.async_payment_succeeded,
 * checkout.session.expired y checkout.session.async_payment_failed).
 *
 * - Pago hecho: resta las unidades vendidas en Sanity, marca el pedido como «Procesando» (en el
 *   pago de Stripe: no hay base de datos de pedidos, ver lib/shop/orders.ts), cierra los demás
 *   pagos abiertos de esas piezas si ya no quedan (como en Shopify, empezar a pagar no las aparta)
 *   y avisa por correo a la tienda y al cliente.
 * - Pago caducado o fallido: no hay nada que hacer (las piezas no se restan hasta que se paga).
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

  // 1) Stock y estado.
  if (!pi.metadata.stock_done) {
    await adjustStock(order.itemKeys, -1);
    // Dos personas han terminado de pagar la última unidad a la vez (casi imposible: al venderse se
    // cierran los demás pagos): se avisa en el pedido para reembolsarlo.
    const twice = await oversold(order.itemKeys).catch(() => []);
    // Con Packlink, el precio se calculó en el carrito con un código postal: si en el pago puso
    // otro (p. ej. de Baleares o Canarias), el envío puede costar distinto.
    const norm = (z: string) => z.replace(/\s+/g, "").toUpperCase();
    const zipChanged = order.quotedZip && order.address?.postalCode && norm(order.quotedZip) !== norm(order.address.postalCode);
    const note = [
      twice.length
        ? `Atención: ${twice.map((n) => `«${n}»`).join(", ")} se ha vendido también en otro pedido y no quedan unidades. Reembolsa este pedido (o la pieza) y avisa al cliente.`
        : "",
      zipChanged
        ? `Atención: el envío se calculó para el código postal ${order.quotedZip}, pero la dirección es del ${order.address!.postalCode}. Revisa el precio en Packlink antes de enviarlo.`
        : "",
    ]
      .filter(Boolean)
      .join(" ")
      .slice(0, 490);
    if (note) order.note = note;
    await updateOrderMeta(order, { order_status: "paid", stock_done: "1", ...(note ? { note } : {}) });
  }
  // Los demás pagos abiertos de esas piezas, si ya no quedan, se cierran: ya no se pueden pagar.
  await closeOutsold(sessionId, order.itemKeys).catch((e) => console.error("[pago] No se han podido cerrar otros pagos:", e));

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
