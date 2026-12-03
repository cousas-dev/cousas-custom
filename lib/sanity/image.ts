import { createImageUrlBuilder } from "@sanity/image-url";
import { dataset, projectId } from "@/sanity/env";

const builder = createImageUrlBuilder({ projectId, dataset });

/** Foto tal como la pide GROQ (ver IMAGE en lib/sanity/queries.ts). */
export type SanityImage = {
  _key?: string;
  asset?: { _id: string; url: string; metadata?: { dimensions?: { width: number; height: number } } } | null;
  crop?: { top: number; bottom: number; left: number; right: number } | null;
  hotspot?: { x: number; y: number } | null;
  alt?: string | null;
};

/** Foto lista para components/Picture.tsx: dirección, tamaños (srcset) y centro de interés. */
export type Photo = {
  /** Identificador estable de la foto (el de Sanity). */
  id: string;
  url: string;
  width: number;
  height: number;
  alt: string;
  srcset: string;
  /** Centro de interés [x, y] en % de la foto ya recortada (object-position). */
  focal: [number, number];
  /** (Sin uso: el recorte ya viene hecho en la dirección.) */
  crop?: null;
};

/** Tamaños que se piden al CDN de Sanity (en WebP/AVIF si el navegador los admite). */
const WIDTHS = [600, 1200, 2400];

/**
 * Convierte una foto de Sanity en una foto de la web. El recorte («crop») lo hace el CDN de Sanity
 * en la propia dirección; el centro de interés («hotspot») se pasa a % de la foto recortada, para
 * encuadrarla con object-position en cada hueco del diseño.
 */
export function toPhoto(img: SanityImage | null | undefined, fallbackAlt = ""): Photo | null {
  if (!img?.asset?.url) return null;
  const dims = img.asset.metadata?.dimensions ?? { width: 2400, height: 3200 };
  const c = img.crop ?? { top: 0, bottom: 0, left: 0, right: 0 };
  const cropW = Math.max(0.01, 1 - c.left - c.right);
  const cropH = Math.max(0.01, 1 - c.top - c.bottom);
  const width = Math.round(dims.width * cropW);
  const height = Math.round(dims.height * cropH);
  const hx = img.hotspot?.x ?? 0.5;
  const hy = img.hotspot?.y ?? 0.5;
  const clamp = (v: number) => Math.min(100, Math.max(0, v));
  const focal: [number, number] = [
    clamp(((hx - c.left) / cropW) * 100),
    clamp(((hy - c.top) / cropH) * 100),
  ];
  const at = (w: number) => builder.image(img).width(Math.min(w, width)).auto("format").quality(85).url();
  const widths = WIDTHS.filter((w) => w < width).concat(width <= WIDTHS[WIDTHS.length - 1] ? [width] : []);
  return {
    id: img._key ?? img.asset._id,
    url: at(Math.min(2400, width)),
    width,
    height,
    alt: img.alt || fallbackAlt,
    srcset: (widths.length ? widths : [WIDTHS[0]]).map((w) => `${at(w)} ${Math.min(w, width)}w`).join(", "),
    focal,
  };
}

/** Varias fotos (las que no tienen archivo se quitan). */
export const toPhotos = (imgs: (SanityImage | null)[] | null | undefined, fallbackAlt = "") =>
  (imgs ?? []).map((i) => toPhoto(i, fallbackAlt)).filter((p): p is Photo => p !== null);
