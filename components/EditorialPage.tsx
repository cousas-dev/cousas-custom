import { WithFooter } from "./WithFooter";
import { decodeEntities } from "@/lib/format";

/**
 * Página de texto editada en el Studio (Páginas, con bloques): título a la izquierda y el
 * contenido con la rejilla de la web (estilos en globals.css, «Páginas de texto»).
 * - «texto» (legales y la intro de encargos): título en las columnas 1-2 y el texto de la 3 a la 9
 *   (móvil: título 1-2 y texto 3-6, en la misma fila).
 * - «about»: título arriba (móvil) o en las columnas 1-2, y el contenido de la 4 a la 10.
 * Dentro del contenido, cada bloque ocupa todo el ancho; un bloque «Columnas» de dos columnas
 * reparte la izquierda (3 columnas en escritorio, 2 en móvil) y la derecha (el resto).
 * Así, desdel Studio se pueden mover párrafos y cambiar o añadir imágenes sin tocar código.
 */
export function EditorialPage({
  title,
  html,
  variant = "texto",
  contentClassName,
  fitScreen = false,
  lazyImages = false,
  centered = false,
  titleClassName,
  dark = false,
  children,
}: {
  title: string;
  html: string;
  variant?: "texto" | "about";
  /** Columnas del contenido, si no son las de la variante (p. ej. encargos: 3-6). */
  contentClassName?: string;
  /**
   * Página con el bloque final debajo (Encargos): como la Tienda, mide como mínimo la pantalla
   * entera y deja debajo el espacio de antes del bloque final (--before-closing).
   */
  fitScreen?: boolean;
  /**
   * Fotos con carga diferida («lazy», como las deja el editor): para cuando la página va oculta
   * en un tamaño de pantalla (así no se descargan donde no se ven).
   */
  lazyImages?: boolean;
  /**
   * Escritorio: el contenido (y el título) centrado en vertical en la pantalla, encima del pie
   * (Encargos). La página ocupa todo el alto que deja el pie y el contenido va en el centro (el
   * título, arriba del todo de ese bloque). Arriba solo deja la cabecera y un poco más
   * (--ficha-arriba) y abajo un margen: así, si el contenido cabe, el pie se ve siempre sin scroll
   * (con --content-top arriba y abajo, en pantallas de 1080 px el pie quedaba fuera).
   */
  centered?: boolean;
  /** Columnas del título, si no son las de la variante (p. ej. encargos: 1-2 en escritorio). */
  titleClassName?: string;
  /** Fondo de la página en crema oscuro, el color del jarrón (Encargos). */
  dark?: boolean;
  /** Contenido de más debajo del texto (p. ej. el formulario de encargos). */
  children?: React.ReactNode;
}) {
  const about = variant === "about";
  const closing = fitScreen || about; // con bloque final debajo (que lleva el pie)
  const page = (
    <div
      // Con bloque final debajo: al menos la pantalla. Sin él (Encargos, legales), lo que mida, con
      // el pie debajo (WithFooter): si cabe, el pie se ve abajo de la pantalla, sin scroll.
      className={`page-grid items-start pt-[var(--content-top)] ${closing ? "min-h-svh pb-[var(--before-closing)]" : centered ? "pb-[var(--page-bottom)] lg:flex-1 lg:content-center lg:pt-[var(--ficha-arriba)] lg:pb-[var(--margin)]" : "pb-[var(--page-bottom)] lg:pb-[200px]"}`}
    >
      <h1
        className={
          about
            ? "page-title col-span-6 mb-[15px] text-lg lg:col-span-2 lg:mb-0"
            : `page-title col-span-2 text-lg ${titleClassName ?? "lg:col-span-2"}`
        }
      >
        {decodeEntities(title)}
      </h1>
      <div
        // El texto, a todo el ancho de sus columnas (sin recortes, como en toda la web).
        className={`editorial wp-content ${contentClassName ?? (about ? "col-span-6 lg:col-span-6 lg:col-start-3" : "col-span-4 col-start-3 lg:col-span-6 lg:col-start-3")}`}
        // Las fotos del texto del Studio también se cargan desde el principio (el editor las
        // marca como «lazy»), como las demás de la web.
        dangerouslySetInnerHTML={{ __html: editorialHtml(html, lazyImages) }}
      />
      {children}
    </div>
  );
  return closing ? page : <WithFooter stickyFooter={centered} dark={dark}>{page}</WithFooter>;
}

/**
 * HTML del editor del Studio, con dos retoques en sus fotos:
 * - Se cargan desde el principio (el editor las marca como «lazy»), como las demás de la web.
 * - Tamaño a descargar (sizes): el editor pone «auto, … 100vw», y «auto» solo vale con «lazy». Sin
 *   él, el navegador entendía «toda la pantalla» y en pantallas retina bajaba la foto original
 *   (de 2000-4000 px): al hacer scroll rápido se veían cargar a trozos. Las fotos del texto ocupan
 *   como mucho unas 4 de las 10 columnas: con esto el navegador elige la de 1200 px (o la de 600).
 */
function editorialHtml(html: string, lazy = false): string {
  return capImageSizes(html)
    .replace(lazy ? /\s(loading|fetchpriority)="[^"]*"/g : /\sloading="[^"]*"/g, "")
    .replace(/<img\b/g, lazy ? '<img loading="lazy"' : '<img loading="eager"')
    .replace(/\ssizes="[^"]*"/g, ' sizes="(min-width: 1024px) 40vw, 100vw"');
}

/**
 * Fotos del editor del Studio: como mucho la versión de 1200 px. el editor pone en la lista
 * (srcset) también la original (de hasta 4160 px) y, en pantallas retina, el navegador la elegía:
 * fotos de varios MB que, al hacer scroll rápido, se veían cargar a trozos. 1200 px bastan para
 * cualquier hueco de la web (un móvil de 3x a todo el ancho pide ~1170 px).
 */
export function capImageSizes(html: string, max = 1200): string {
  return html.replace(/<img\b[^>]*>/g, (img) => {
    const srcset = img.match(/\ssrcset="([^"]*)"/)?.[1];
    if (!srcset) return img;
    const list = srcset
      .split(",")
      .map((c) => c.trim().split(/\s+/))
      .map(([url, w]) => ({ url, w: parseInt(w, 10) }))
      .filter((c) => c.url && c.w > 0)
      .sort((a, b) => a.w - b.w);
    if (!list.length) return img;
    const kept = list.filter((c) => c.w <= max);
    const use = kept.length ? kept : [list[0]];
    const largest = use[use.length - 1].url;
    return img
      .replace(/\ssrcset="[^"]*"/, ` srcset="${use.map((c) => `${c.url} ${c.w}w`).join(", ")}"`)
      .replace(/\ssrc="[^"]*"/, ` src="${largest}"`);
  });
}

