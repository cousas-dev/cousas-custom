import { cacheLife, cacheTag } from "next/cache";
import type { PortableTextBlock } from "@portabletext/types";
import { sanity } from "@/lib/sanity/client";
import { toPhoto, toPhotos, type Photo, type SanityImage } from "@/lib/sanity/image";
import { blocksToHtml, IMAGE } from "@/lib/sanity/queries";
import { COUNTRIES, EU_UK } from "@/lib/countries";
import type { SeoFields } from "@/lib/shop/types";

// Contenidos que se editan en el Studio (Páginas y Métodos de envío), con la misma caché que el catálogo:
// Sanity avisa a /api/revalidate al publicar y la web se actualiza al momento.

export type { Photo };
/** Banner de encargos del final de las fichas: texto (HTML) y foto. */
export type Encargos = { text: string; images: Photo[] };

// En local no llega el aviso de Sanity al publicar (el webhook apunta a la web publicada): ahí la
// caché del servidor se renueva cada minuto, así lo que se cambia en el Studio se ve al recargar
// pasado ese minuto. (Con menos, Next.js deja de poder preparar las páginas sin <Suspense>, como
// Encargos, y da el error «Blocking Route».) `stale`, lo que el navegador reutiliza al navegar,
// 5 min: con menos, Next.js saca estos datos del armazón de la página.
const REVALIDATE = process.env.NODE_ENV === "production" ? 60 * 60 : 60;
const STALE = 300;
function contentCache() {
  cacheLife({ stale: STALE, revalidate: REVALIDATE, expire: 60 * 60 * 24 * 7 });
  cacheTag("content");
}

/** Zona de envío (Studio → Métodos de envío): países y precio por tramos de peso (kg). */
export type ShippingZone = {
  key: string;
  name: string;
  countries: string[];
  rates: { upTo: number; price: number }[];
  freeFrom: number | null;
};

const PACKLINK_FIELDS = [
  "senderName", "senderSurname", "senderCompany", "senderStreet", "senderZip", "senderCity", "senderPhone", "senderEmail",
  "boxLength", "boxWidth", "boxHeight", "boxContent", "packagingExtra", "roundUp",
] as const;
type PacklinkField = (typeof PACKLINK_FIELDS)[number];

type Raw = {
  home: { images: SanityImage[] | null; drop: { active?: boolean; name?: string; date?: string; description?: string } | null; seo: SanityImage | null } | null;
  tienda: { bannerImage: SanityImage | null; bannerText: PortableTextBlock[] | null; seo: SanityImage | null } | null;
  encargos: { images: SanityImage[] | null; types: string[] | null; email: string | null } | null;
  shipping: ({ zones: { _key: string; name?: string; countries?: string[]; rates?: { upTo?: number; price?: number }[]; freeFrom?: number }[] | null; countries?: string[] | null } & Partial<Record<PacklinkField, string | number | boolean>>) | null;
};

/** Las páginas fijas del Studio (Home, Tienda, Encargos) y los métodos de envío, en una lectura. */
async function getSettings(): Promise<Raw> {
  "use cache";
  contentCache();
  return sanity.fetch<Raw>(`{
    "home": *[_id == "home"][0]{ "images": images[]${IMAGE}, drop, "seo": seoImage${IMAGE} },
    "tienda": *[_id == "tienda"][0]{ "bannerImage": bannerImage${IMAGE}, bannerText, "seo": seoImage${IMAGE} },
    "encargos": *[_id == "encargos"][0]{ "images": images[]${IMAGE}, types, email },
    "shipping": *[_id == "shipping"][0]{ zones, countries, ${PACKLINK_FIELDS.join(", ")} }
  }`);
}

/** Banner de encargos del final de las fichas (Studio → Páginas → Tienda). */
export async function getEncargos(): Promise<Encargos> {
  const t = (await getSettings()).tienda;
  const img = toPhoto(t?.bannerImage);
  return { text: blocksToHtml(t?.bannerText), images: img ? [img] : [] };
}

/* ----------------------------------------------------------------------------------------------
   Páginas de texto (Sobre mí, Encargos, legales): Studio → Páginas.
   ---------------------------------------------------------------------------------------------- */
export type TextPage = { title: string; html: string; seo: SeoFields | null };

const toSeo = (img: SanityImage | null | undefined): SeoFields | null => {
  const p = toPhoto(img);
  return p ? { image: { url: p.url, width: p.width, height: p.height, alt: p.alt } } : null;
};

/** Página por su identificador (título y contenido ya en HTML), o null si no existe. */
export async function getPage(slug: string): Promise<TextPage | null> {
  "use cache";
  contentCache();
  const page = await sanity.fetch<{ title: string; body: PortableTextBlock[] | null; seoImage: SanityImage | null } | null>(
    // Encargos es su propio documento («encargos»); las demás, documentos «page» por su slug.
    `*[(_type == "page" && slug.current == $slug) || (_type == "encargosPage" && _id == $slug)][0]{ title, body, "seoImage": seoImage${IMAGE} }`,
    { slug },
  );
  return page ? { title: page.title, html: blocksToHtml(page.body), seo: toSeo(page.seoImage) } : null;
}

/** Sobre mí (Studio → Páginas → Sobre mí): título, texto y foto. */
export type About = { title: string; html: string; photo: Photo | null; seo: SeoFields | null };
export async function getAbout(): Promise<About | null> {
  "use cache";
  contentCache();
  const a = await sanity.fetch<{ title: string | null; text: PortableTextBlock[] | null; photo: SanityImage | null; seoImage: SanityImage | null } | null>(
    `*[_id == "sobre-mi"][0]{ title, text, "photo": photo${IMAGE}, "seoImage": seoImage${IMAGE} }`,
  );
  if (!a) return null;
  return { title: a.title || "Sobre mí", html: blocksToHtml(a.text), photo: toPhoto(a.photo, "Claudia, de Cousas"), seo: toSeo(a.seoImage) };
}

/** Página de encargos: fotos y tipos de pieza del formulario (Studio → Páginas → Encargos). */
export type EncargosPage = { images: Photo[]; types: string[] };
export async function getEncargosPage(): Promise<EncargosPage> {
  const e = (await getSettings()).encargos;
  return { images: toPhotos(e?.images), types: (e?.types ?? []).filter(Boolean) };
}

/** Correo que recibe los encargos y los avisos de pedidos (Studio → Páginas → Encargos). */
export async function getShopEmail(): Promise<string | null> {
  return (await getSettings()).encargos?.email || process.env.SHOP_EMAIL || null;
}

/**
 * Zonas de envío (Studio → Métodos de envío). Sin ninguna, no se puede pagar (el pago avisa de que
 * no hay envíos configurados): mejor eso que cobrar un envío inventado.
 */
/**
 * Países a los que se envía con Packlink (Studio → Métodos de envío → «Países de envío»), en el
 * orden de la lista de la tienda. Sin marcar ninguno: toda la UE y Reino Unido.
 */
export async function getShipCountries(): Promise<string[]> {
  const chosen = new Set(((await getSettings()).shipping?.countries ?? []).map((c) => String(c).toUpperCase()));
  const list = COUNTRIES.map((c) => c.value).filter((c) => chosen.has(c));
  return list.length ? list : EU_UK;
}

export async function getShippingZones(): Promise<ShippingZone[]> {
  const zones = (await getSettings()).shipping?.zones ?? [];
  return zones
    .map((z) => ({
      key: z._key,
      name: z.name ?? "",
      countries: (z.countries ?? []).map((c) => c.trim().toUpperCase()).filter((c) => /^[A-Z]{2}$/.test(c)),
      rates: (z.rates ?? [])
        .filter((r): r is { upTo: number; price: number } => typeof r.upTo === "number" && typeof r.price === "number")
        .sort((x, y) => x.upTo - y.upTo),
      freeFrom: typeof z.freeFrom === "number" ? z.freeFrom : null,
    }))
    .filter((z) => z.name && z.countries.length && z.rates.length);
}

/**
 * Precio del envío de una zona para un pedido: el del primer tramo cuyo «hasta» admite el peso (kg);
 * gratis si el importe llega a «gratis a partir de». null: la zona no admite ese peso.
 */
export function shippingPrice(zone: ShippingZone, weightKg: number, subtotal: number): number | null {
  const rate = zone.rates.find((r) => weightKg <= r.upTo);
  if (!rate) return null;
  return zone.freeFrom !== null && subtotal >= zone.freeFrom ? 0 : rate.price;
}

/** Datos de Packlink PRO (Studio → Métodos de envío): dirección de recogida y paquete por defecto. */
export type PacklinkSettings = {
  sender: { name: string; surname: string; company: string; street1: string; zip_code: string; city: string; country: string; phone: string; email: string };
  box: { length: number; width: number; height: number };
  content: string;
  /** Precio en la web: el de Packlink + embalaje, redondeado al euro siguiente si se pide. */
  packagingExtra: number;
  roundUp: boolean;
};
export async function getPacklinkSettings(): Promise<PacklinkSettings | null> {
  const s = (await getSettings()).shipping;
  const str = (k: PacklinkField) => String(s?.[k] ?? "").trim();
  const num = (k: PacklinkField) => (typeof s?.[k] === "number" ? (s[k] as number) : 0);
  const sender = {
    name: str("senderName"),
    surname: str("senderSurname"),
    company: str("senderCompany"),
    street1: str("senderStreet"),
    zip_code: str("senderZip"),
    city: str("senderCity"),
    country: "ES",
    phone: str("senderPhone"),
    email: str("senderEmail"),
  };
  const box = { length: num("boxLength"), width: num("boxWidth"), height: num("boxHeight") };
  // Sin dirección de recogida o sin medidas, no se puede crear el envío.
  if (!sender.name || !sender.street1 || !sender.zip_code || !sender.city || !box.length || !box.width || !box.height) return null;
  return {
    sender,
    box,
    content: str("boxContent") || "Cerámica artesanal",
    packagingExtra: num("packagingExtra"),
    roundUp: s?.roundUp !== false,
  };
}

/** Home: fotos del scroll infinito y el próximo drop (Studio → Páginas → Home). */
export type Drop = { active: boolean; name: string; date: string | null; description: string };
export type Home = { images: Photo[]; drop: Drop };
export async function getHome(): Promise<Home> {
  const h = (await getSettings()).home;
  return {
    images: toPhotos(h?.images),
    drop: {
      active: Boolean(h?.drop?.active),
      name: h?.drop?.name ?? "",
      date: h?.drop?.date ?? null,
      description: h?.drop?.description ?? "",
    },
  };
}

/**
 * ¿Está la tienda cerrada por un drop? Mientras el drop está activo y no ha llegado su fecha (o no
 * tiene fecha). Al llegar la fecha se abre sola.
 */
export function isDropClosing(drop: Drop, now = Date.now()): boolean {
  if (!drop.active) return false;
  if (!drop.date) return true;
  return now < new Date(drop.date).getTime();
}

/** SEO de la home y la tienda (Studio → Páginas → Home / Tienda; vacía = automática). */
export type SiteSeo = { home: SeoFields; tienda: SeoFields };
export async function getSiteSeo(): Promise<SiteSeo | null> {
  const s = await getSettings();
  return { home: toSeo(s.home?.seo) ?? { image: null }, tienda: toSeo(s.tienda?.seo) ?? { image: null } };
}
