import { connection } from "next/server";
import { stripe } from "@/lib/stripe";
import { toOrderView, type OrderView } from "@/lib/shop/orders";

/**
 * Lista de pedidos del panel: los pagos completados de Stripe Checkout, del más reciente al más
 * antiguo, de 50 en 50 (`after`: el id del último de la página anterior). Las piezas de cada uno
 * salen de su resumen (metadato «summary», que pone app/api/checkout). Sin los eliminados del
 * panel (metadato «archived»: siguen en Stripe).
 */
export type OrderRow = Pick<OrderView, "id" | "number" | "status" | "date" | "email" | "total" | "shippingName"> & {
  customer: string;
  summary: string;
};

export async function listOrders(after?: string): Promise<{ rows: OrderRow[]; next: string | null }> {
  await connection();
  const page = await stripe().checkout.sessions.list({
    status: "complete",
    limit: 50,
    ...(after && /^cs_[A-Za-z0-9_]+$/.test(after) ? { starting_after: after } : {}),
    expand: ["data.payment_intent.latest_charge", "data.shipping_cost.shipping_rate"],
  });
  const rows = page.data.flatMap((s) => {
    const o = toOrderView(s);
    if (o.archived) return [];
    return {
      id: o.id,
      number: o.number,
      status: o.status,
      date: o.date,
      email: o.email,
      total: o.total,
      shippingName: o.shippingName,
      customer: o.address?.name || s.customer_details?.name || o.email,
      summary: s.metadata?.summary ?? "",
    };
  });
  return { rows, next: page.has_more ? (page.data.at(-1)?.id ?? null) : null };
}
