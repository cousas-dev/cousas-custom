import Link from "next/link";
import { Picture } from "./Picture";

export type HomeGalleryItem = {
  key: string;
  src: string;
  srcset?: string | null;
  focal?: [number, number] | null;
  alt: string;
  /** Si la foto lleva a algún sitio (p. ej. la ficha del producto). */
  href?: string;
};

/**
 * Posiciones en escritorio (columna de la rejilla donde empieza cada foto, desde 0): las fotos van
 * de dos en dos por fila, alternando estas dos filas para que queden salteadas.
 */
const DESKTOP_ROWS = [
  [1, 5.5],
  [3, 7.5],
];

/**
 * Home: las fotos sueltas y salteadas por la rejilla, cada una de columna y media de ancho (3 / 4).
 * Escritorio: dos por fila, en posiciones que se van alternando. Móvil: una por fila, de 4
 * columnas, centrada (columnas 2-5), con mucho aire entre ellas.
 * Medidas en globals.css (.home-gallery).
 */
export function HomeGallery({ items, copy = false }: { items: HomeGalleryItem[]; /** Copia repetida (arriba): oculta a lectores de pantalla y sin tabulador. */ copy?: boolean }) {
  if (!items.length) return null;
  const rows = Math.ceil(items.length / 2);
  return (
    <div
      className="home-gallery"
      data-gallery-copy
      aria-hidden={copy || undefined}
      inert={copy || undefined}
      style={{ "--rows": rows, "--count": items.length } as React.CSSProperties}
    >
      {items.map((item, i) => {
        const row = Math.floor(i / 2);
        const style = {
          "--xd": DESKTOP_ROWS[row % 2][i % 2],
          "--yd": row,
          "--xm": 1,
          "--ym": i,
        } as React.CSSProperties;
        const photo = (
          <Picture
            src={item.src}
            srcSet={item.srcset}
            focal={item.focal}
            alt={item.alt}
            sizes="(min-width: 1024px) 15vw, 50vw"
            priority={!copy && i < 2}
            className="object-cover"
          />
        );
        return item.href ? (
          <Link key={item.key} href={item.href} className="home-gallery-item photo-bg" style={style}>
            {photo}
          </Link>
        ) : (
          <div key={item.key} className="home-gallery-item photo-bg" style={style}>
            {photo}
          </div>
        );
      })}
    </div>
  );
}
