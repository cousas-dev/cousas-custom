import { revalidateTag } from "next/cache";
import { sanityWrite } from "@/lib/sanity/client";
import { boxOf, parseKey, type BoxUnits } from "@/lib/shop/availability";

/** «clave:unidades,clave:unidades» (metadatos del pago) → lista. */
function parseItems(items: string) {
  return items
    .split(",")
    .filter(Boolean)
    .map((part) => {
      const [key, qty] = part.split(":");
      return { key, quantity: Math.max(1, Number(qty) || 1), ...parseKey(key) };
    });
}

/**
 * Suma (devolución) o resta (venta) unidades en Sanity, del producto o de su color. También en
 * el borrador del producto si Claudia lo tiene a medio editar en el Studio: si no, al publicarlo
 * volvería a poner las unidades de antes (y el Studio enseña el borrador, no lo publicado).
 */
export async function adjustStock(items: string, direction: -1 | 1) {
  const list = parseItems(items);
  if (!list.length) return;
  const write = sanityWrite();
  const ids = [...new Set(list.map((i) => i.productId))];
  const existing = new Set(
    await write.fetch<string[]>(`*[_id in $ids]._id`, { ids: [...ids, ...ids.map((id) => `drafts.${id}`)] }),
  );
  const tx = write.transaction();
  for (const i of list) {
    for (const id of [i.productId, `drafts.${i.productId}`]) {
      if (!existing.has(id)) continue;
      // La clave del color va dentro de la ruta del parche: solo letras, números, - y _.
      if (i.variantKey && !/^[A-Za-z0-9_-]+$/.test(i.variantKey)) continue;
      const field = i.variantKey ? `variants[_key=="${i.variantKey}"].stock` : "stock";
      tx.patch(id, (p) => (direction < 0 ? p.dec({ [field]: i.quantity }) : p.inc({ [field]: i.quantity })));
    }
  }
  await tx.commit();
  // La tienda enseña las unidades nuevas enseguida (sin esperar al aviso de Sanity).
  revalidateTag("catalog", { expire: 0 });
}

/** Las cajas de las piezas del pedido, con sus unidades (sin caja: null, la de Métodos de envío). */
export async function orderBoxUnits(items: string): Promise<BoxUnits> {
  const list = parseItems(items);
  if (!list.length) return [];
  const ids = [...new Set(list.map((i) => i.productId))];
  const rows = await sanityWrite().fetch<{ _id: string; boxLength: number | null; boxWidth: number | null; boxHeight: number | null }[]>(
    `*[_id in $ids]{ _id, boxLength, boxWidth, boxHeight }`,
    { ids },
  );
  return list.map((i) => {
    const r = rows.find((x) => x._id === i.productId);
    return { box: r ? boxOf(r) : null, quantity: i.quantity };
  });
}

/** Peso total del pedido en kg (pesos con embalaje de Sanity × unidades; sin peso, 0). */
export async function orderWeightKg(items: string): Promise<number> {
  const list = parseItems(items);
  if (!list.length) return 0;
  const ids = [...new Set(list.map((i) => i.productId))];
  const rows = await sanityWrite().fetch<{ _id: string; weight: number | null }[]>(`*[_id in $ids]{ _id, weight }`, { ids });
  const grams = list.reduce((n, i) => n + (rows.find((r) => r._id === i.productId)?.weight ?? 0) * i.quantity, 0);
  return grams / 1000;
}

/**
 * Piezas del pedido que han quedado por debajo de 0 unidades (justo después de restarlas): se han
 * vendido dos veces porque dos personas terminaron de pagar la última a la vez. Devuelve sus
 * nombres («Jarrón Eter (Arena)»).
 */
export async function oversold(items: string): Promise<string[]> {
  const list = parseItems(items);
  if (!list.length) return [];
  const ids = [...new Set(list.map((i) => i.productId))];
  const rows = await sanityWrite().fetch<{ _id: string; name: string; stock: number | null; variants: { _key: string; name: string; stock: number | null }[] | null }[]>(
    `*[_id in $ids]{ _id, name, stock, "variants": variants[]{ _key, name, stock } }`,
    { ids },
    { cache: "no-store" },
  );
  return list.flatMap((i) => {
    const p = rows.find((r) => r._id === i.productId);
    if (!p) return [];
    if (!i.variantKey) return (p.stock ?? 0) < 0 ? [p.name] : [];
    const v = p.variants?.find((x) => x._key === i.variantKey);
    return v && (v.stock ?? 0) < 0 ? [`${p.name} (${v.name})`] : [];
  });
}
