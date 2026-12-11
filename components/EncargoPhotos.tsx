"use client";

import { useRef, useState } from "react";
import { Picture } from "@/components/Picture";
import type { Photo } from "@/lib/sanity/image";

/** Flecha de la web hacia la izquierda o la derecha. */
function Chevron({ left = false }: { left?: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 10 8" width="10" height="8" fill="none" stroke="currentColor" strokeWidth="0.75" className={left ? "rotate-180" : ""}>
      <path d="M0 4h9.4M6 0.6 9.4 4 6 7.4" />
    </svg>
  );
}

/**
 * Fotos de la página de encargos en el móvil: una sola foto en el centro (columnas 2-5) y una flecha a
 * cada lado para pasar a la anterior o la siguiente (vuelve a empezar al llegar al final). También se
 * pasa deslizando el dedo de lado. Las flechas se pulsan en un cuadrado de 44 × 44 px (el mínimo
 * cómodo para el dedo), centrado en la flecha: la flecha no se mueve de su sitio. La nueva aparece con un fundido encima de la anterior. Solo se piden la foto que se ve y las de los lados (para que al
 * pasar ya estén cargadas). En escritorio no sale: allí van una debajo de otra (encargos/page.tsx).
 */
export function EncargoPhotos({ images }: { images: Photo[] }) {
  const [index, setIndex] = useState(0);
  // La que se veía antes: se queda debajo mientras la nueva aparece encima con un fundido.
  const [prev, setPrev] = useState<number | null>(null);
  const n = images.length;
  const go = (step: number) => {
    setPrev(index);
    setIndex((index + step + n) % n);
  };
  const touch = useRef<{ x: number; y: number } | null>(null);
  if (!n) return null;
  const near = (i: number) => n <= 3 || i === index || i === prev || i === (index + 1) % n || i === (index - 1 + n) % n;

  return (
    <div className="col-span-6 mt-[60px] grid grid-cols-6 items-center gap-x-[var(--gutter)] lg:hidden" aria-roledescription="carrusel" aria-label="Fotos de encargos">
      {n > 1 && (
        <button type="button" onClick={() => go(-1)} aria-label="Foto anterior" className="col-start-1 row-start-1 -ml-[17px] flex size-[44px] items-center justify-center justify-self-start">
          <Chevron left />
        </button>
      )}
      <div
        className="photo-bg relative col-span-4 col-start-2 row-start-1 aspect-[3/4] overflow-hidden"
        onTouchStart={(e) => {
          const t = e.touches[0];
          touch.current = t ? { x: t.clientX, y: t.clientY } : null;
        }}
        onTouchEnd={(e) => {
          const start = touch.current;
          const t = e.changedTouches[0];
          touch.current = null;
          if (!start || !t || n < 2) return;
          const dx = t.clientX - start.x;
          // Deslizar de lado (más de 40 px y más de lado que de arriba abajo).
          if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(t.clientY - start.y)) go(dx < 0 ? 1 : -1);
        }}
      >
        {images.map((img, i) =>
          near(i) ? (
            <div
              key={`${img.url}-${i}`}
              aria-hidden={i !== index}
              className={`absolute inset-0 ${i === index ? `z-10 ${prev !== null ? "photo-fade" : ""}` : i === prev ? "" : "invisible"}`}
            >
              <Picture
                src={img.url}
                srcSet={img.srcset}
                focal={img.focal}
                crop={img.crop}
                alt={img.alt}
                sizes="65vw"
                className="object-cover"
                only="mobile"
              />
            </div>
          ) : null,
        )}
      </div>
      {n > 1 && (
        <button type="button" onClick={() => go(1)} aria-label="Foto siguiente" className="col-start-6 row-start-1 -mr-[17px] flex size-[44px] items-center justify-center justify-self-end">
          <Chevron />
        </button>
      )}
    </div>
  );
}
