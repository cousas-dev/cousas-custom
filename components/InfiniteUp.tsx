"use client";

import { useLayoutEffect, useRef } from "react";

/**
 * Home: fotos también hacia arriba. Dentro van varias copias de la galería (las de arriba, repetidas;
 * la última, la de verdad: data-gallery-copy en cada una). Al entrar, la página se coloca con la
 * última copia a 100 px del borde de arriba (120 en móvil), así que si se hace scroll hacia arriba hay fotos; y si se llega
 * cerca del principio, salta una copia hacia abajo sin que se note (las copias son iguales): hacia
 * arriba no se acaba nunca. Hacia abajo, la galería termina y sigue el pie.
 */
export function InfiniteUp({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const copies = el.querySelectorAll<HTMLElement>("[data-gallery-copy]");
    if (copies.length < 2) return;
    const top = (n: HTMLElement) => n.getBoundingClientRect().top + window.scrollY;
    // Distancia entre una copia y la siguiente (lo que se salta).
    const period = () => top(copies[1]) - top(copies[0]);
    // Al entrar, la galería de verdad empieza a 100 px del borde de arriba de la pantalla en
    // escritorio y a 120 en móvil (como el resto de páginas). Si la página ya viene más abajo (al recargar), se deja donde estaba.
    // Se repite en los dos fotogramas siguientes: al entrar desde otra página, Next.js sube la página
    // arriba del todo justo después (y en el móvil a veces el navegador recoloca el scroll al cargar),
    // y eso deshacía la colocación.
    const place = () => {
      const gap = window.matchMedia("(min-width: 1024px)").matches ? 100 : 120;
      const start = top(copies[copies.length - 1]) - gap;
      if (window.scrollY < start - 1) window.scrollTo(0, start);
    };
    place();
    let f2 = 0;
    const f1 = requestAnimationFrame(() => {
      place();
      f2 = requestAnimationFrame(place);
    });

    // El salto se hace cuando la página se queda quieta: si se hiciera mientras se desliza por la
    // inercia del dedo, el móvil cortaba ese deslizamiento de golpe (tirón). Solo si se llega casi
    // al principio se salta en el momento.
    let timer = 0;
    const jump = () => {
      const p = period();
      if (p > 0 && window.scrollY < p / 2) window.scrollTo(0, window.scrollY + p);
    };
    const onScroll = () => {
      window.clearTimeout(timer);
      if (window.scrollY < 20) jump();
      else timer = window.setTimeout(jump, 300);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(f1);
      cancelAnimationFrame(f2);
      window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return <div ref={ref}>{children}</div>;
}
