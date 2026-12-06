"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { setSelectedVariant } from "@/lib/variant-store";

export type CardSwatch = { id: string; label: string; swatch: string; soldOut: boolean };

/**
 * Fotos de la tarjeta de la tienda.
 * - Con ratón: al pasar por encima de la foto se ve la segunda (con un fundido). Solo se carga
 *   al pasar por encima la primera vez, para no pedirlas todas al abrir la tienda. Esa primera
 *   vez, la segunda foto se pone primero transparente y no entra hasta que ha cargado: si no, al
 *   aparecer ya visible (sin un estado de partida) no había fundido y el cambio era de golpe.
 * - Producto con colores: casillas a la derecha, en la fila del nombre y el precio. Al pulsar una, la ficha se abre con ese
 *   color elegido.
 */
export function CardImages({
  productId,
  slides,
  swatches,
  name,
  price,
  href,
  soldOut = false,
}: {
  productId: string;
  /** Con href, solo la foto es un enlace (la tienda); sin él, la tarjeta entera va dentro de un enlace. */
  href?: string;
  slides: ReactNode[];
  swatches: CardSwatch[];
  /** Nombre (arriba) y precio (debajo). */
  name: ReactNode;
  price: ReactNode;
  /** Vendido: «Vendido» en el sitio del precio (sin las casillas de color). */
  soldOut?: boolean;
}) {
  const [armed, setArmed] = useState(false); // la 2.ª foto ya puesta (se carga al pasar por primera vez)
  const [hover, setHover] = useState(false);
  const [ready, setReady] = useState(false); // la 2.ª foto ya ha cargado (y está puesta en transparente)
  const layer = useRef<HTMLDivElement>(null);
  const second = slides[1];

  useEffect(() => {
    if (!armed || ready) return;
    const img = layer.current?.querySelector("img");
    let frame = 0;
    // Un fotograma después, para que el navegador pinte antes la capa transparente (si no, no hay
    // de dónde partir y el fundido no se ve).
    const show = () => {
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => setReady(true));
      });
    };
    if (!img || (img.complete && img.naturalWidth > 0)) {
      show();
      return () => cancelAnimationFrame(frame);
    }
    img.addEventListener("load", show, { once: true });
    img.addEventListener("error", show, { once: true });
    return () => {
      img.removeEventListener("load", show);
      img.removeEventListener("error", show);
      cancelAnimationFrame(frame);
    };
  }, [armed, ready]);

  const photoClass = "photo-bg relative block aspect-[3/4] overflow-hidden";
  const photoProps = {
    className: photoClass,
    onPointerEnter: (e: React.PointerEvent) => {
      if (e.pointerType !== "mouse" || !second) return;
      setArmed(true);
      setHover(true);
    },
    onPointerLeave: () => setHover(false),
  };
  const photos = (
    <>
      {/* La primera siempre debajo: mientras la segunda carga (es transparente), se sigue viendo esa. */}
      <div className="absolute inset-0">{slides[0]}</div>
      {armed && (
        <div
          ref={layer}
          aria-hidden="true"
          className={`absolute inset-0 transition-opacity duration-500 ${hover && ready ? "" : "opacity-0"}`}
        >
          {second}
        </div>
      )}
    </>
  );
  const swatchList = swatches.length > 1 && (
    <div className="flex shrink-0 gap-[4px]">
      {swatches.map((s) => (
        <span
          key={s.id}
          title={s.soldOut ? `${s.label} · vendido` : s.label}
          onClick={() => setSelectedVariant(productId, s.id)}
          className={`size-[10px] cursor-pointer ${s.soldOut ? "opacity-40" : ""}`}
          style={{ backgroundColor: s.swatch || "#d9d4d4" }}
        >
          <span className="sr-only">{s.label}</span>
        </span>
      ))}
    </div>
  );

  return (
    <>
      {href ? (
        <Link href={href} {...photoProps}>
          {photos}
        </Link>
      ) : (
        <div {...photoProps}>{photos}</div>
      )}
      {/* Debajo de la foto: el nombre y, en la misma fila, el precio a la mitad (globals.css,
          .card-info) y las casillas de color, a la derecha. */}
      <div className="mt-[8px]">
        <div className="card-info">
          {name}
          {/* El precio a la mitad y, en la misma fila, las casillas de color a la derecha. */}
          <div className="flex items-center justify-between gap-[10px]">
            {/* Vendido: «Vendido» en el sitio del precio. */}
            {soldOut ? <p>Vendido</p> : price}
            {!soldOut && swatchList}
          </div>
        </div>
      </div>
    </>
  );
}
