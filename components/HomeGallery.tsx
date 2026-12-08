import { Picture } from "./Picture";

export type HomeGalleryItem = {
  key: string;
  src: string;
  srcset?: string | null;
  focal?: [number, number] | null;
  alt: string;
  /** Horizontal: en 4:3 (las verticales, en 3:4). */
  landscape?: boolean;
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
 * Home: las fotos sueltas y salteadas por la rejilla, cada una de columna y media de ancho, en 3:4 las
 * verticales y en 4:3 las horizontales.
 * Escritorio: dos por fila, en posiciones que se van alternando. Móvil: una por fila, de 4
 * columnas, centrada (columnas 2-5), con mucho aire entre ellas.
 * Medidas en globals.css (.home-gallery).
 */
export function HomeGallery({
  items,
  copy = false,
  large = false,
}: {
  items: HomeGalleryItem[];
  /** Copia repetida (arriba o abajo): oculta a lectores de pantalla y sin tabulador. */
  copy?: boolean;
  /** Fotos más grandes («Home 2»). */
  large?: boolean;
}) {
  if (!items.length) return null;
  const rows = Math.ceil(items.length / 2);
  // Cada foto se coloca debajo de las anteriores: lo que miden las de arriba depende de cuántas son
  // verticales (3:4) y cuántas horizontales (4:3, más bajas). Se cuentan aquí y el CSS hace la cuenta.
  // Móvil: una por fila. Escritorio: dos por fila; una fila es baja solo si sus dos fotos son
  // horizontales (si no, mide lo que la vertical).
  const rowLandscape = Array.from({ length: rows }, (_, r) => items.slice(r * 2, r * 2 + 2).every((i) => i.landscape));
  const before = (list: boolean[], n: number) => {
    const l = list.slice(0, n).filter(Boolean).length;
    return { p: n - l, l };
  };
  const mobile = items.map((i) => !!i.landscape);
  const totalM = before(mobile, items.length);
  const totalD = before(rowLandscape, rows);
  return (
    <div
      className={`home-gallery${large ? " home-gallery--large" : ""}`}
      data-gallery-copy
      data-gallery-real={copy ? undefined : ""}
      aria-hidden={copy || undefined}
      inert={copy || undefined}
      style={
        {
          "--rows": rows,
          "--count": items.length,
          "--pm-all": totalM.p,
          "--lm-all": totalM.l,
          "--pd-all": totalD.p,
          "--ld-all": totalD.l,
        } as React.CSSProperties
      }
    >
      {items.map((item, i) => {
        const row = Math.floor(i / 2);
        const m = before(mobile, i);
        const d = before(rowLandscape, row);
        const style = {
          "--xd": DESKTOP_ROWS[row % 2][i % 2],
          "--pm": m.p,
          "--lm": m.l,
          "--pd": d.p,
          "--ld": d.l,
        } as React.CSSProperties;
        return (
          <div key={item.key} className={`home-gallery-item photo-bg${item.landscape ? " is-landscape" : ""}${item.landscape && !rowLandscape[row] ? " is-beside-tall" : ""}`} style={style}>
            <Picture
              src={item.src}
              srcSet={item.srcset}
              focal={item.focal}
              alt={item.alt}
              sizes={large ? "(min-width: 1024px) 18vw, 60vw" : "(min-width: 1024px) 15vw, 50vw"}
              priority={!copy && i < 2}
              className="object-cover"
            />
          </div>
        );
      })}
    </div>
  );
}
