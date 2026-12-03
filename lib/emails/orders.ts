import { escapeHtml, sendEmail } from "@/lib/email";
import { getShopEmail } from "@/lib/content";
import { siteUrl } from "@/lib/seo";
import type { OrderStatus, OrderView } from "@/lib/shop/orders";
import { customerBlock, layout, orderTable, p, section } from "./layout";

/**
 * Correos de los pedidos (diseño en ./layout.ts):
 * - Al pagar: «Nuevo pedido» a la tienda y «Gracias por tu pedido» al cliente (app/api/stripe/webhook).
 * - Al cambiar el estado en el panel (/admin/pedidos): enviado (con el seguimiento), cancelado o
 *   reembolsado.
 */
export type NotifiableStatus = Exclude<OrderStatus, "pending">;

const hello = (o: OrderView) => (o.firstName ? `Hola, ${escapeHtml(o.firstName)}.` : "Hola.");

/** «Nuevo pedido» para la tienda: todo el pedido, la dirección y el enlace al panel. */
export async function sendShopNewOrder(o: OrderView) {
  const to = await getShopEmail().catch(() => null);
  if (!to) return;
  await sendEmail({
    to,
    replyTo: o.email || undefined,
    subject: `Nuevo pedido ${o.number}`,
    html: layout({
      title: "Nuevo pedido",
      number: o.number,
      intro: `Has recibido un pedido de ${escapeHtml(o.address?.name || o.email)}. Cuando lo envíes, márcalo como enviado en el panel, con el seguimiento: al cliente le llegará el aviso.`,
      action: { href: `${siteUrl()}/admin/pedidos/${o.id}`, label: "Abrir el pedido" },
      content:
        (o.note ? section("Atención", p(escapeHtml(o.note), "padding-top:16px;")) : "") +
        orderTable(o) +
        customerBlock(o, { phone: o.phone, email: o.email }),
    }),
  });
}

/** Correo al cliente según el estado del pedido. Devuelve si se ha enviado. */
export async function sendCustomerStatus(o: OrderView, status: NotifiableStatus) {
  if (!o.email) return false;
  const shop = await getShopEmail().catch(() => null);
  const t = o.tracking;
  const msg: Record<NotifiableStatus, { subject: string; title: string; intro: string; action?: { href: string; label: string } }> = {
    paid: {
      subject: `Gracias por tu pedido (${o.number})`,
      title: "Gracias por tu pedido",
      intro: `${hello(o)} Tu pedido está confirmado. Cada pieza está hecha a mano, así que la prepararemos con mimo antes de enviarla. Te avisaremos en cuanto salga.`,
    },
    shipped: {
      subject: `Tu pedido está en camino (${o.number})`,
      title: "Tu pedido está en camino",
      intro: `${hello(o)} Ya hemos enviado tu pedido${t.carrier ? ` con ${escapeHtml(t.carrier)}` : ""}.${t.number ? ` El número de seguimiento es ${escapeHtml(t.number)}.` : ""}`,
      action: t.url ? { href: t.url, label: "Seguir el envío" } : undefined,
    },
    cancelled: {
      subject: `Tu pedido ha sido cancelado (${o.number})`,
      title: "Pedido cancelado",
      intro: `${hello(o)} Tu pedido ha sido cancelado. Si tienes cualquier duda, responde a este correo.`,
    },
    refunded: {
      subject: `Te hemos devuelto el importe (${o.number})`,
      title: "Reembolso hecho",
      intro: `${hello(o)} Hemos devuelto el importe de tu pedido. Según tu banco, puede tardar de 5 a 10 días en aparecer en tu cuenta.`,
    },
  };
  const m = msg[status];
  return sendEmail({
    to: o.email,
    replyTo: shop ?? undefined,
    subject: m.subject,
    html: layout({
      title: m.title,
      number: o.number,
      intro: m.intro,
      action: m.action,
      preheader: m.intro.replace(/<[^>]+>/g, ""),
      content: orderTable(o) + customerBlock(o),
    }),
  });
}
