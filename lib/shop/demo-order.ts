import { getProducts } from "@/lib/shop/catalog";
import type { OrderView } from "@/lib/shop/orders";

/**
 * Pedido de ejemplo para ver la página «Gracias» sin comprar: /pedido/gracias?session_id=demo.
 * Solo fuera de producción (en local y en las pruebas); en cousas.eu no existe. Usa las dos
 * primeras piezas de la tienda (la segunda, 2 unidades).
 */
export const isDemoOrder = (sessionId: string | undefined) => sessionId === "demo" && process.env.VERCEL_ENV !== "production";

export async function getDemoOrder(): Promise<OrderView> {
  const products = (await getProducts({ perPage: 2 })).slice(0, 2);
  const items = products.map((p, i) => {
    const quantity = i === 1 ? 2 : 1;
    const variant = p.variations?.[0];
    return {
      id: `${p.id}-${i}`,
      name: p.name,
      variant: variant ? Object.values(variant.attributes).join(" · ") : "",
      quantity,
      total: Number(p.price) * quantity,
      image: variant?.images?.[0]?.src ?? p.images[0]?.src ?? null,
    };
  });
  const shippingTotal = 8;
  return {
    id: "demo",
    number: "C-0000",
    paid: true,
    status: "paid",
    date: new Date().toISOString(),
    email: "nombre@correo.com",
    phone: "",
    firstName: "Nombre",
    items,
    itemKeys: "",
    shippingName: "A domicilio · Correos Express",
    packlinkService: "",
    quotedZip: "",
    shippingTotal,
    discountTotal: 0,
    total: items.reduce((sum, it) => sum + it.total, 0) + shippingTotal,
    refunded: 0,
    address: { name: "Nombre Apellido", line1: "Calle Mayor 1", line2: "2º B", postalCode: "28013", city: "Madrid", state: "", country: "ES" },
    tracking: { carrier: "", number: "", url: "" },
    notified: [],
    note: "",
    packlinkRef: "",
    packlinkError: "",
    archived: false,
    paymentIntentId: null,
    stripeUrl: "",
  };
}
