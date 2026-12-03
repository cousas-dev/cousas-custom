"use client";

import { useState } from "react";
import { Picture } from "./Picture";
import type { ProductImage } from "@/lib/shop/types";

/**
 * Fotos de la ficha en móvil: la grande (3 / 4, a todo el ancho) y, debajo, todas en pequeño, en
 * una fila, de 2 columnas de ancho cada una. Al pulsar una,
 * pasa a ser la grande (con un fundido); la elegida se ve entera y las demás, más claras.
 * Las grandes van todas una encima de otra (solo se ve la elegida): así, al cambiar, ya están
 * cargadas y no hay salto.
 */
export function MobileGallery({
  images,
  name,
  className = "",
}: {
  images: ProductImage[];
  name: string;
  className?: string;
}) {
  const [active, setActive] = useState(0);
  if (!images.length) return null;

  const big = (
    <div className="relative aspect-[3/4] overflow-hidden bg-background-dark">
      {images.map((img, i) => (
        <div
          key={img.id}
          aria-hidden={i !== active}
          className={`absolute inset-0 transition-opacity duration-300 ${i === active ? "opacity-100" : "opacity-0"}`}
        >
          <Picture
            src={img.src}
            srcSet={img.srcset}
            focal={img.focal}
            crop={img.crop}
            alt={img.alt || name}
            sizes="100vw"
            className="object-cover"
            priority={i === 0}
          />
        </div>
      ))}
    </div>
  );
  if (images.length < 2) return <div className={className}>{big}</div>;

  return (
    // La grande a todo el ancho y, debajo, las pequeñas en una fila, alineadas a la izquierda, cada
    // una de 2 columnas de ancho, sean cuantas sean (si no caben, con scroll horizontal).
    <div className={className}>
      {big}
      <div className="no-scrollbar mt-[var(--gutter)] flex gap-[var(--gutter)] overflow-x-auto overscroll-x-contain">
        {images.map((img, i) => (
          <button
            key={img.id}
            type="button"
            onClick={() => setActive(i)}
            aria-label={`Ver la foto ${i + 1} de ${images.length}`}
            aria-pressed={i === active}
            className={`relative aspect-[3/4] w-[calc(2*var(--col)+var(--gutter))] shrink-0 select-none overflow-hidden bg-background-dark transition-opacity duration-300 ${i === active ? "opacity-100" : "opacity-50"}`}
          >
            <Picture
              src={img.src}
              srcSet={img.srcset}
              focal={img.focal}
              crop={img.crop}
              alt=""
              sizes="25vw"
              className="object-cover"
            />
          </button>
        ))}
      </div>
    </div>
  );
}
