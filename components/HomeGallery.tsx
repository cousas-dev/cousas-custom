import type { Drop, Photo } from "@/lib/content";
import { DropBanner } from "./DropBanner";
import { HomeStage } from "./HomeStage";
import { Picture } from "./Picture";

/**
 * Home (Figma «home»): fotos que suben solas sin parar (scroll infinito automático) y, si hay un
 * drop activo, su anuncio con la cuenta atrás (DropBanner). Las fotos se eligen en Studio →
 * Páginas → Home.
 *
 * Colocación (globals.css, «Home»): en escritorio, dos fotos por fila y filas alternas (columnas
 * 2 y 8 · 5 y 12 de la rejilla, más o menos); en móvil, una debajo de otra, centradas. La tira de
 * fotos va repetida dos veces y se desplaza hacia arriba exactamente lo que mide una: al terminar
 * vuelve al principio sin que se note. También se puede mover a mano (rueda o dedo) y, sin drop,
 * un clic en cualquier sitio lleva a la tienda (components/HomeStage.tsx).
 */
export function HomeGallery({
  images,
  drop,
}: {
  images: Photo[];
  drop: Drop;
}) {
  // Para que el bucle encaje con el patrón de escritorio (2 por fila, filas alternas), cada vuelta
  // tiene un número de fotos múltiplo de 4: si no lo es, se repite la lista.
  let set = images;
  while (set.length > 0 && set.length % 4 !== 0) set = [...set, ...images];
  set = set.slice(0, Math.max(4, set.length - (set.length % 4)));
  const rowsDesktop = set.length / 2;
  const rowsMobile = set.length;

  return (
    <HomeStage
      clickable={!(drop.active && drop.date)}
      style={
        {
          "--rows-d": rowsDesktop,
          "--rows-m": rowsMobile,
          "--dur-d": `${rowsDesktop * 8}s`,
          "--dur-m": `${rowsMobile * 7}s`,
        } as React.CSSProperties
      }
    >
      {set.length > 0 && (
        <div className="home-track" aria-hidden="true">
          {[0, 1].map((copy) => (
            <div key={copy} className="home-set">
              {set.map((img, i) => {
                const row = Math.floor(i / 2);
                const slot = (row % 2) * 2 + (i % 2); // 0, 1 (fila A) · 2, 3 (fila B)
                return (
                  <div
                    key={`${copy}-${i}`}
                    className="home-item"
                    style={
                      {
                        "--rd": row,
                        "--rm": i,
                        "--slot": slot,
                      } as React.CSSProperties
                    }
                    data-slot={slot}
                    // Fotos horizontales: en 4:3 (mismo ancho que las verticales, menos altas).
                    data-landscape={img.width > img.height ? "" : undefined}
                  >
                    <Picture
                      src={img.url}
                      srcSet={img.srcset}
                      focal={img.focal}
                      crop={img.crop}
                      alt=""
                      sizes="(min-width: 1024px) 10vw, 50vw"
                      className="object-cover"
                      priority={copy === 0 && i < 4}
                    />
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}
      {/* Velo que desenfoca todas las fotos de golpe al pasar el ratón por el anuncio del drop (una sola
          capa con backdrop-filter, en vez de desenfocar cada foto: mucho más ligero). */}
      {drop.active && drop.date && (
        <div className="home-veil" aria-hidden="true" />
      )}
      {drop.active && drop.date && (
        <DropBanner
          name={drop.name}
          date={drop.date}
          description={drop.description}
        />
      )}
    </HomeStage>
  );
}
