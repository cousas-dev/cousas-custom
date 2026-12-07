"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Móvil: barra fija abajo de la pantalla, blanca, de 75 px de alto, con todo centrado en vertical: el nombre y el precio a la izquierda (`info`) y
 * «Añadir al carrito» a la derecha (con las casillas de color encima, si las hay). Más el hueco de
 * la barra de Safari en iPhone. Se ve desde que carga la ficha y desaparece cuando se llega al final
 * de la ficha (la marca invisible de debajo entra en pantalla).
 */
export function MobileBuyBar({
  info,
  children,
  center = false,
}: {
  info: React.ReactNode;
  children: React.ReactNode;
  /** Sin colores: «Añadir al carrito» centrado en vertical con el nombre y el precio (si no, por abajo). */
  center?: boolean;
}) {
  const end = useRef<HTMLDivElement>(null);
  const [atEnd, setAtEnd] = useState(false);

  useEffect(() => {
    const el = end.current;
    if (!el) return;
    // Final alcanzado: la marca está en pantalla o ya por encima. Se mira la posición en cada
    // scroll (no con IntersectionObserver): al volver atrás, el navegador salta de golpe al final
    // y la marca pasa de estar debajo a estar encima sin «cruzar» la pantalla, así que el observer
    // no avisaba y la barra seguía visible abajo del todo.
    let frame = 0;
    const check = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() =>
        setAtEnd(el.getBoundingClientRect().top < window.innerHeight),
      );
    };
    check();
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, []);

  return (
    <>
      <div ref={end} aria-hidden="true" className="lg:hidden" />
      <div
        className={`fixed inset-x-0 bottom-0 z-20 box-content flex h-[75px] items-center justify-between bg-[var(--bg)] px-[var(--margin)] pb-[env(safe-area-inset-bottom)] transition-opacity duration-300 lg:hidden ${atEnd ? "pointer-events-none opacity-0" : ""}`}
      >
        {/* La fila, centrada en vertical en la barra; dentro, los dos lados alineados por abajo (el
            precio a la altura de «Añadir al carrito»), o centrados entre sí si no hay colores. */}
        <div
          className={`flex w-full justify-between ${center ? "items-center" : "items-end"}`}
        >
          <div>{info}</div>
          <div className="text-right">{children}</div>
        </div>
      </div>
    </>
  );
}
