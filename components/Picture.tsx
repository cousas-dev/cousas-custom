/* eslint-disable @next/next/no-img-element -- a propósito: las fotos se sirven tal cual. */
import type { CSSProperties, ReactElement } from "react";
import { thumbnailSrc } from "@/lib/format";

/** Recorte marcado en Medios: zona en % de la original y su proporción (ancho / alto). */
export type ImageCrop = {
  x: number;
  y: number;
  w: number;
  h: number;
  ratio: number;
};

/**
 * Foto del CDN de Sanity, sin pasar por el optimizador de Next.js (ni por el de Netlify).
 * lib/sanity/image.ts prepara la lista de tamaños (`srcSet`, en WebP/AVIF según el navegador);
 * con `sizes`, el navegador elige el tamaño justo para cada pantalla. Así la web no
 * redimensiona nada y el tráfico de fotos sale del CDN de Sanity, no del hosting.
 *
 * Ocupa toda la caja de su contenedor (como `fill` de next/image), que debe tener
 * `position: relative` y tamaño propio. Cada hueco mantiene la proporción del diseño y la
 * foto lo llena (como `object-fit: cover`) centrada en su punto de interés (`focal`).
 * El recorte del Studio ya viene aplicado en la dirección de la foto; el «hotspot» llega como
 * `focal`.
 */
export function Picture({
  src,
  srcSet,
  sizes,
  alt,
  className,
  style,
  focal,
  crop,
  priority = false,
  decoding = "async",
  lazyOnMobile = false,
  only,
}: {
  src: string;
  srcSet?: string | null;
  sizes?: string;
  alt: string;
  className?: string;
  style?: CSSProperties;
  /** Centro de interés [x, y] en % de la parte recortada (el «hotspot» del Studio). */
  focal?: [number, number] | null;
  crop?: ImageCrop | null;
  /** Foto visible al cargar la página (cabeceras, primera foto): se pide antes que las demás. */
  priority?: boolean;
  /** «sync»: el navegador no pinta la foto hasta tenerla lista (sin hueco vacío un instante). */
  decoding?: "async" | "sync" | "auto";
  /**
   * En el móvil, la foto no se pide al cargar sino al acercarse a ella (para fotos lejos del
   * principio, como las de Encargos o las filas de productos). En escritorio, como siempre.
   * Lo hace components/MobileLazyPhotos.tsx.
   */
  lazyOnMobile?: boolean;
  /**
   * Foto que solo se ve en escritorio o solo en el móvil (p. ej. la ficha de producto, que tiene una
   * composición para cada uno y la otra oculta): en la otra pantalla no se descarga.
   */
  only?: "desktop" | "mobile";
}) {
  const imgProps = {
    src: largestFromSrcSet(srcSet) ?? src,
    srcSet: srcSet || undefined,
    // Todas las fotos se piden al cargar la página (no al acercarse a la pantalla): al hacer
    // scroll ya están y no aparecen de golpe. Las de arriba («priority») van primero.
    loading: "eager" as const,
    fetchPriority: priority ? ("high" as const) : undefined,
    decoding,
    className,
  };
  // Móvil: un <source> solo para el móvil con una imagen vacía (no se descarga nada); la lista de
  // verdad va en data-lazy-srcset y MobileLazyPhotos la pone al acercarse. En escritorio el
  // <source> no aplica y el <img> se pide en el momento, como siempre.
  // «only»: en la pantalla en la que no se ve, un <source> con la imagen vacía (no se descarga nada).
  const wrap = (img: ReactElement, imgSizes: string | undefined) =>
    only ? (
      <picture>
        <source media={only === "desktop" ? MOBILE : DESKTOP} srcSet={EMPTY} />
        {img}
      </picture>
    ) : lazyOnMobile && srcSet ? (
      <picture>
        {/* suppressHydrationWarning: MobileLazyPhotos cambia estos atributos a propósito, a veces
            antes de que React termine de cargar esta parte de la página (si no, avisa de que no
            coinciden con el HTML del servidor). */}
        <source media={MOBILE} srcSet={EMPTY} data-lazy-srcset={srcSet} data-lazy-sizes={imgSizes} suppressHydrationWarning />
        {img}
      </picture>
    ) : (
      img
    );
  const fx = focal?.[0] ?? 50;
  const fy = focal?.[1] ?? 50;

  if (!crop || !(crop.w > 0 && crop.h > 0 && crop.ratio > 0)) {
    return wrap(
      <img
        {...imgProps}
        alt={alt}
        sizes={srcSet ? sizes : undefined}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          objectPosition: focal ? `${fx}% ${fy}%` : undefined,
          ...style,
        }}
      />,
      srcSet ? sizes : undefined,
    );
  }

  // Con recorte. La caja de fuera es un «container» y la foto se mide en cqw/cqh (ancho y alto
  // del hueco), así que funciona con cualquier tamaño de hueco, sin JavaScript:
  // - la parte recortada mide como mínimo el hueco (como «cover»): ancho = max(100cqw, 100cqh × proporción);
  // - la foto entera es esa parte ampliada (÷ ancho y alto del recorte);
  // - se desplaza para que la parte recortada quede dentro y el punto de interés, donde toca.
  const cropW = `max(100cqw, calc(100cqh * ${crop.ratio}))`;
  const cropH = `calc(var(--crop-w) / ${crop.ratio})`;
  return (
    <span
      style={{
        position: "absolute",
        inset: 0,
        overflow: "hidden",
        containerType: "size",
      }}
    >
      {wrap(
      <img
        {...imgProps}
        alt={alt}
        // La foto se ve más grande que el hueco: se pide en proporción a lo que se amplía.
        sizes={srcSet && sizes ? scaleSizes(sizes, 100 / crop.w) : undefined}
        style={
          {
            "--crop-w": cropW,
            "--crop-h": cropH,
            position: "absolute",
            maxWidth: "none",
            width: `calc(var(--crop-w) * ${100 / crop.w})`,
            height: `calc(var(--crop-h) * ${100 / crop.h})`,
            left: `calc((100cqw - var(--crop-w)) * ${fx / 100} - var(--crop-w) * ${crop.x / crop.w})`,
            top: `calc((100cqh - var(--crop-h)) * ${fy / 100} - var(--crop-h) * ${crop.y / crop.h})`,
            ...style,
          } as CSSProperties
        }
      />,
      srcSet && sizes ? scaleSizes(sizes, 100 / crop.w) : undefined,
      )}
    </span>
  );
}

/** Pantallas de móvil (como `lg:` de Tailwind, al revés). */
const MOBILE = "(max-width: 1023.98px)";
const DESKTOP = "(min-width: 1024px)";
/** GIF transparente de 1 px, dentro del propio HTML (no se descarga nada). */
const EMPTY = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

/** `sizes` con cada medida multiplicada (p. ej. «50vw» → «calc(50vw * 2)»). */
function scaleSizes(sizes: string, factor: number): string {
  if (!(factor > 1)) return sizes;
  const f = Math.round(factor * 100) / 100;
  return sizes
    .split(",")
    .map((part) => {
      const m = part.trim().match(/^(\(.*\)\s+)?(.+)$/);
      return m ? `${m[1] ?? ""}calc(${m[2]} * ${f})` : part;
    })
    .join(", ");
}

/**
 * La versión más grande de la lista (la última del srcset). Se usa como `src` para que,
 * si un navegador no entiende srcset, tampoco descargue la original de Medios, que puede
 * pesar mucho.
 */
function largestFromSrcSet(srcSet?: string | null): string | null {
  const last = srcSet?.split(",").pop()?.trim().split(/\s+/)[0];
  return last || null;
}

/**
 * Versión pequeña de una foto para miniaturas como la del carrito (thumbnailSrc, lib/format.ts):
 * así no se descarga una foto grande para enseñarla en pequeño.
 */
export function smallestImageSrc(
  img?: { src: string; srcset?: string | null } | null,
): string | null {
  if (!img) return null;
  return thumbnailSrc(img.src, img.srcset);
}
