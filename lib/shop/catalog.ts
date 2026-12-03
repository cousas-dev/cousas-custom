import { cacheLife, cacheTag } from "next/cache";
import type { PortableTextBlock } from "@portabletext/types";
import { sanity } from "@/lib/sanity/client";
import { toPhotos, type SanityImage } from "@/lib/sanity/image";
import { blocksToHtml, IMAGE } from "@/lib/sanity/queries";
import type { Measures, Product, ProductImage, Variation } from "./types";

// Catálogo desde Sanity, con la caché de Next.js («use cache», etiqueta «catalog»). Sanity avisa al
// publicar (app/api/revalidate) y la web reserva y vende piezas con revalidateTag("catalog"), así
// que la caché puede durar mucho; se refresca sola cada hora como red de seguridad.
// En local no llega el aviso de Sanity al publicar (el webhook apunta a la web publicada): ahí la
// caché del servidor se renueva cada minuto, así lo que se cambia en el Studio se ve al recargar
// pasado ese minuto. (Con menos, Next.js deja de poder preparar las páginas sin <Suspense>, como
// Encargos, y da el error «Blocking Route».) `stale`, lo que el navegador reutiliza al navegar,
// 5 min: con menos, Next.js saca estos datos del armazón de la página.
const REVALIDATE = process.env.NODE_ENV === "production" ? 60 * 60 : 60;
const STALE = 300;
function catalogCache() {
  cacheLife({ stale: STALE, revalidate: REVALIDATE, expire: 60 * 60 * 24 * 7 });
  cacheTag("catalog");
}

// Como en WooCommerce, la tienda enseña las unidades que hay de verdad: una pieza que alguien está
// pagando sigue a la venta (y solo pasa a «Vendido» cuando se paga). Las reservas de los pagos a
// medias solo cuentan al ir a pagar (lib/shop/availability.ts), para no venderla dos veces.
// «images»: la foto principal y detrás la galería (productos de antes sin foto principal: solo la
// galería).
const PRODUCT = `{
  _id, name, "slug": slug.current, price, compareAtPrice, stock, description, measures,
  "images": array::compact([mainImage] + coalesce(images, []))[]${IMAGE},
  "hover": hoverImage${IMAGE},
  "category": category->{ _id, name, "slug": slug.current },
  "variants": variants[]{ _key, name, swatch, stock, "images": images[]${IMAGE} }
}`;

type RawProduct = {
  _id: string;
  name: string;
  slug: string;
  price: number | null;
  compareAtPrice: number | null;
  stock: number | null;
  description: PortableTextBlock[] | null;
  measures: Measures | null;
  images: SanityImage[] | null;
  hover: SanityImage | null;
  category: { _id: string; name: string; slug: string } | null;
  variants: { _key: string; name: string; swatch?: string; stock?: number; images: SanityImage[] | null }[] | null;
};

const money = (n: number | null | undefined) => (typeof n === "number" ? n.toFixed(2) : "");

function images(raw: SanityImage[] | null, name: string): ProductImage[] {
  return toPhotos(raw, name).map((p) => ({ id: p.id, src: p.url, srcset: p.srcset, alt: p.alt, focal: p.focal, crop: null }));
}

function toProduct(r: RawProduct): Product {
  const price = money(r.price);
  const onSale = typeof r.compareAtPrice === "number" && typeof r.price === "number" && r.compareAtPrice > r.price;
  const regular = onSale ? money(r.compareAtPrice) : price;
  const variations: Variation[] | undefined = r.variants?.length
    ? r.variants.map((v) => {
        const available = Math.max(0, v.stock ?? 0);
        return {
          id: `${r._id}~${v._key}`,
          attributes: { Color: v.name },
          price,
          regular_price: regular,
          stock_status: available > 0 ? "instock" : "outofstock",
          stock_quantity: available,
          purchasable: available > 0 && price !== "",
          swatch: v.swatch ?? "",
          images: images(v.images, `${r.name} · ${v.name}`),
        };
      })
    : undefined;
  const available = variations
    ? variations.reduce((n, v) => n + v.stock_quantity, 0)
    : Math.max(0, r.stock ?? 0);
  const measures = r.measures && Object.values(r.measures).some(Boolean) ? r.measures : null;
  const hover = r.hover ? images([r.hover], r.name)[0] ?? null : null;
  return {
    id: r._id,
    name: r.name,
    slug: r.slug,
    description: blocksToHtml(r.description),
    price,
    regular_price: regular,
    on_sale: onSale,
    purchasable: available > 0 && price !== "",
    stock_status: available > 0 ? "instock" : "outofstock",
    stock_quantity: available,
    categories: r.category ? [{ id: r.category._id, name: r.category.name, slug: r.category.slug }] : [],
    images: images(r.images, r.name),
    variations,
    hover,
    measures,
  };
}

/** Productos de la tienda, en el orden que Claudia elige en el Studio (arrastrando). */
export async function getProducts(opts: { perPage?: number } = {}): Promise<Product[]> {
  "use cache";
  catalogCache();
  const rows = await sanity.fetch<RawProduct[]>(
    `*[_type == "product" && defined(slug.current)] | order(orderRank asc) [0...$n] ${PRODUCT}`,
    { n: opts.perPage ?? 48 },
  );
  return rows.map(toProduct);
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  "use cache";
  catalogCache();
  const row = await sanity.fetch<RawProduct | null>(`*[_type == "product" && slug.current == $slug][0] ${PRODUCT}`, { slug });
  return row ? toProduct(row) : null;
}

/** Slugs de todos los productos (sitemap). */
export async function getAllProductSlugs(): Promise<string[]> {
  "use cache";
  catalogCache();
  return sanity.fetch<string[]>(`*[_type == "product" && defined(slug.current)].slug.current`);
}
