"use client";

import { useEffect, useRef } from "react";

/**
 * Tramo del desvanecimiento, en px respecto al final del bloque del producto (al borde de abajo
 * de la pantalla): empieza cuando faltan FADE_START px para llegar y termina cuando faltan
 * FADE_END px (antes, un poco más abajo: de 40 px antes a 60 px después).
 */
const FADE_START = 200;
const FADE_END = 100;

/**
 * Barra de móvil de la ficha (nombre, precio y «Añadir al carrito»). Va pegada abajo de la pantalla
 * mientras se ve el producto y, al llegar al final de sus fotos, baja su opacidad hasta
 * desaparecer justo antes de «Productos relacionados». Su sitio al final de la ficha (donde se
 * despega) queda 50 px por debajo del contenido.
 * Con position="top" (prueba), va pegada arriba, justo debajo de la cabecera (su fondo crema llega
 * hasta el borde de arriba, por detrás de la cabecera), y se desvanece en los últimos
 * FADE_TOP px del bloque del producto.
 */
const FADE_TOP = 100;

export function MobileProductBar({
  children,
  position = "bottom",
  tall = false,
}: {
  children: React.ReactNode;
  position?: "top" | "bottom";
  /** Un poco más alta (con colores: las casillas encima de «Añadir al carrito»). */
  tall?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const bar = ref.current;
    const block = bar?.parentElement; // bloque del producto: la barra se pega dentro de él
    if (!bar || !block) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const end = block.getBoundingClientRect().bottom;
      const opacity =
        position === "top"
          ? // Lo que queda del bloque por debajo de la barra.
            Math.min(1, Math.max(0, (end - bar.getBoundingClientRect().bottom) / FADE_TOP))
          : // Distancia entre el final del bloque y el borde inferior de la pantalla.
            Math.min(1, Math.max(0, (end - window.innerHeight - FADE_END) / (FADE_START - FADE_END)));
      bar.style.opacity = String(opacity);
      bar.style.visibility = opacity === 0 ? "hidden" : "visible";
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [position]);

  return (
    <div
      ref={ref}
      className={
        position === "top"
          ? "sticky top-0 z-20 flex items-center justify-between bg-background px-[var(--margin)] pb-[14px] pt-[calc(var(--header-h)+4px)] lg:hidden"
          : `sticky bottom-0 z-20 mt-[50px] flex min-h-[calc(56px+var(--safe-bottom))] items-center justify-between border-t border-line bg-background px-[var(--margin)] lg:hidden ${tall ? "pb-[calc(18px+var(--safe-bottom))] pt-[18px]" : "pb-[calc(12px+var(--safe-bottom))] pt-[12px]"}`
      }
    >
      {children}
    </div>
  );
}
