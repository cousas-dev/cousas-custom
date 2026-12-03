import { toHTML } from "@portabletext/to-html";
import type { PortableTextBlock } from "@portabletext/types";
import { toPhoto, type SanityImage } from "./image";

/** Lo que se pide de cada foto. */
export const IMAGE = `{ _key, alt, crop, hotspot, asset->{ _id, url, metadata { dimensions { width, height } } } }`;

/**
 * Texto de Sanity (Portable Text) a HTML, con el mismo marcado que daba WordPress (<p>, <a>,
 * <strong>, <figure><img></figure>) para que los estilos de la web (.wp-content) sirvan igual.
 */
/** Para atributos HTML: escapa &, ", < y >. */
const attr = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * Enlace seguro: solo web (http/https), correo, teléfono, rutas de la propia web y anclas. Nada de
 * «javascript:» ni «data:» (podrían ejecutar código en la web aunque se escriban en el Studio).
 */
export function safeHref(href: string | undefined): string | null {
  const h = (href ?? "").trim();
  if (/^(https?:|mailto:|tel:)/i.test(h) || /^\/(?!\/)/.test(h) || h.startsWith("#")) return h;
  return null;
}

export function blocksToHtml(blocks: PortableTextBlock[] | null | undefined): string {
  if (!blocks?.length) return "";
  return toHTML(blocks, {
    components: {
      types: {
        image: ({ value }: { value: SanityImage }) => {
          const p = toPhoto(value);
          if (!p) return "";
          return `<figure class="wp-block-image"><img src="${attr(p.url)}" srcset="${attr(p.srcset)}" sizes="(min-width: 1024px) 30vw, 100vw" width="${p.width}" height="${p.height}" alt="${attr(p.alt)}" style="object-position:${p.focal[0]}% ${p.focal[1]}%" loading="lazy" decoding="async"></figure>`;
        },
      },
      marks: {
        link: ({ children, value }: { children: string; value?: { href?: string } }) => {
          const href = safeHref(value?.href);
          if (!href) return children; // enlace no válido: solo el texto
          const external = /^https?:\/\//i.test(href);
          return `<a href="${attr(href)}"${external ? ' target="_blank" rel="noopener noreferrer"' : ""}>${children}</a>`;
        },
      },
    },
  });
}
