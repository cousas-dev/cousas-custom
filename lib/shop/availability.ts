import { sanity } from "@/lib/sanity/client";

/**
 * Lo que se puede comprar ahora de cada pieza del carrito, leído de Sanity en el momento (sin
 * caché): precio, nombre, foto y unidades libres (las unidades menos las apartadas en pagos a
 * medias). Lo usa el pago (app/api/checkout) para no fiarse de lo que guarda el navegador.
 */
export type Sellable = {
  key: string;
  productId: string;
  variantKey: string | null;
  name: string;
  variantName: string | null;
  price: number;
  available: number;
  /** Unidades apartadas ahora mismo en pagos a medias de otras personas. */
  reserved: number;
  imageUrl: string | null;
  slug: string;
  /** Peso con embalaje, en gramos (0 si el producto no lo tiene). */
  weight: number;
  /** Caja en la que se envía (null si el producto no la tiene: se usa la de Métodos de envío). */
  box: Box | null;
};

/** Medidas de una caja, en cm. */
export type Box = { length: number; width: number; height: number };

/** Caja de un producto, si tiene las tres medidas. */
export function boxOf(p: { boxLength?: number | null; boxWidth?: number | null; boxHeight?: number | null }): Box | null {
  const [length, width, height] = [p.boxLength, p.boxWidth, p.boxHeight];
  return length && width && height && length > 0 && width > 0 && height > 0 ? { length, width, height } : null;
}

/** Piezas de un pedido con su caja (null: la caja por defecto de Métodos de envío) y unidades. */
export type BoxUnits = { box: Box | null; quantity: number }[];

/**
 * Caja de un pedido, como si se apilaran todas sus piezas: la base de la caja más grande y la altura
 * necesaria para que quepa el volumen de todas (una pieza sola: su caja). P. ej. 2 jarrones de
 * 25 × 25 × 30 y 4 imanes de 15 × 10 × 4 → 25 × 25 × 64. Es una estimación (mejor por arriba que por
 * debajo): si al final van en otra caja, se cambia en Packlink antes de pagar la etiqueta.
 */
export function orderBoxFor(units: BoxUnits, fallback: Box): Box {
  const vol = (b: Box) => b.length * b.width * b.height;
  let biggest: Box | null = null;
  let total = 0;
  for (const u of units) {
    if (!(u.quantity > 0)) continue;
    const b = u.box ?? fallback;
    total += vol(b) * u.quantity;
    if (!biggest || vol(b) > vol(biggest)) biggest = b;
  }
  if (!biggest) return fallback;
  const height = Math.max(biggest.height, Math.ceil(total / (biggest.length * biggest.width)));
  return { length: biggest.length, width: biggest.width, height };
}

/** «id» o «id~claveDelColor» → sus dos partes. */
export function parseKey(key: string): { productId: string; variantKey: string | null } {
  const [productId, variantKey] = key.split("~");
  return { productId, variantKey: variantKey || null };
}

export async function getSellable(keys: string[]): Promise<Map<string, Sellable>> {
  const ids = [...new Set(keys.map((k) => parseKey(k).productId))];
  const rows = await sanity.withConfig({ useCdn: false }).fetch<
    {
      _id: string;
      name: string;
      slug: string;
      price: number | null;
      weight: number | null;
      boxLength: number | null;
      boxWidth: number | null;
      boxHeight: number | null;
      stock: number | null;
      image: string | null;
      reserved: number;
      variants: { _key: string; name: string; stock: number | null; image: string | null; reserved: number }[] | null;
    }[]
  >(
    `*[_type == "product" && _id in $ids]{
      _id, name, "slug": slug.current, price, weight, boxLength, boxWidth, boxHeight, stock, "image": coalesce(mainImage, images[0]).asset->url,
      "reserved": coalesce(math::sum(*[_type == "reservation" && product._ref == ^._id && !defined(variantKey) && expiresAt > now()].quantity), 0),
      "variants": variants[]{ _key, name, stock, "image": images[0].asset->url,
        "reserved": coalesce(math::sum(*[_type == "reservation" && product._ref == ^.^._id && variantKey == ^._key && expiresAt > now()].quantity), 0) }
    }`,
    { ids },
    { cache: "no-store" },
  );
  const out = new Map<string, Sellable>();
  for (const key of keys) {
    const { productId, variantKey } = parseKey(key);
    const p = rows.find((r) => r._id === productId);
    if (!p || typeof p.price !== "number") continue;
    if (variantKey) {
      const v = p.variants?.find((x) => x._key === variantKey);
      if (!v) continue;
      out.set(key, {
        key, productId, variantKey, name: p.name, variantName: v.name, price: p.price, slug: p.slug,
        available: Math.max(0, (v.stock ?? 0) - v.reserved), reserved: v.reserved, imageUrl: v.image ?? p.image, weight: p.weight ?? 0, box: boxOf(p),
      });
    } else {
      out.set(key, {
        key, productId, variantKey: null, name: p.name, variantName: null, price: p.price, slug: p.slug,
        available: Math.max(0, (p.stock ?? 0) - p.reserved), reserved: p.reserved, imageUrl: p.image, weight: p.weight ?? 0, box: boxOf(p),
      });
    }
  }
  return out;
}
