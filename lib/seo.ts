import type { Metadata } from "next";
import { decodeEntities } from "@/lib/format";
import type { SeoFields } from "@/lib/shop/types";

// SEO automático: cada página saca su título, descripción e imagen para redes de los datos
// que ya hay en el Studio, así no hay que rellenar nada a mano.
// Títulos «Jarrón Gaia – Cousas» (plantilla en app/layout.tsx).

export const SITE_NAME = "Cousas";
export const SITE_DESCRIPTION =
  "Cerámica hecha a mano por Claudia Vidal: piezas únicas, colecciones y encargos.";

/**
 * Dirección pública de la web (SEO, correos y vuelta desde el pago):
 * - Producción (Vercel, rama «main»): SITE_URL (el dominio real) o, si no está, la de Vercel.
 * - Ramas de prueba de Netlify (p. ej. «dev»): su propia dirección (DEPLOY_PRIME_URL, la pone
 *   Netlify sola), así el pago vuelve a la web de prueba y no a la de verdad.
 * - En local: SITE_URL o localhost.
 */
export const siteUrl = () => {
  const env = process.env;
  const preview = env.CONTEXT && env.CONTEXT !== "production" ? env.DEPLOY_PRIME_URL : "";
  // Vercel: su dirección de producción (si no se ha puesto SITE_URL con el dominio real).
  const vercel = env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${env.VERCEL_PROJECT_PRODUCTION_URL}` : "";
  // En una web publicada (Vercel o Netlify), un SITE_URL de local (copiado de .env.local) no vale:
  // el pago devolvía al cliente a localhost. Se ignora y se usa la dirección del hosting.
  const deployed = Boolean(env.VERCEL || env.NETLIFY);
  const site = deployed && /\/\/(localhost|127\.0\.0\.1|192\.168\.)/.test(env.SITE_URL ?? "") ? "" : env.SITE_URL;
  return (preview || site || vercel || env.URL || "http://localhost:3000").replace(/\/+$/, "");
};

/** Texto plano de un HTML, recortado a `max` caracteres (sin cortar palabras). */
export function plainText(html: string | null | undefined, max = 160): string {
  const text = decodeEntities((html ?? "").replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
  if (text.length <= max) return text;
  return `${text.slice(0, text.lastIndexOf(" ", max - 1)).replace(/[,.;:\s]+$/, "")}…`;
}

type Img = { url?: string; src?: string; width?: number; height?: number; alt?: string } | null | undefined;

/**
 * Metadatos de una página: título, descripción, dirección canónica e imagen para redes. La
 * imagen elegida en el Studio (campo «SEO» de cada producto o página: `seo`) manda sobre la
 * automática.
 */
export function pageMetadata({
  title,
  description,
  path,
  image: autoImage,
  seo,
}: {
  title?: string;
  description?: string;
  path: string;
  image?: Img;
  seo?: SeoFields | null;
}): Metadata {
  const image: Img = seo?.image ?? autoImage;
  const url = image?.url ?? image?.src;
  const images = url ? [{ url, width: image?.width, height: image?.height, alt: image?.alt || title }] : undefined;
  return {
    title,
    description: description || undefined,
    alternates: { canonical: path },
    openGraph: { title: title ? `${title} – ${SITE_NAME}` : SITE_NAME, description: description || undefined, url: path, images },
    twitter: { card: "summary_large_image", images: url ? [url] : undefined },
  };
}
