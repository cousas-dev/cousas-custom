"use client";

import { useLayoutEffect, useRef } from "react";

/** Evento que avisa a AutoScroll de un salto de la galería (detail: px saltados), para que no lo tome por un scroll de la persona. */
export const GALLERY_JUMP = "cousas:gallery-jump";

/**
 * Home: galería infinita hacia arriba y hacia abajo, en móvil y escritorio. Dentro van varias copias
 * iguales de la galería (data-gallery-copy), la de verdad en medio (data-gallery-real). Al entrar,
 * la página se coloca con la de verdad a 95 px del borde de arriba en escritorio (30 bajo la cabecera) y a 120 en móvil. Cuando el
 * scroll se aleja más de media copia de ella, hacia arriba o hacia abajo, salta una copia entera en
 * sentido contrario: como las copias son iguales, no se nota, y nunca se llega a ningún final.
 *
 * Cuándo salta: si el dedo acaba de mover la página (arrastrando o por la inercia), espera a que se
 * quede quieta, porque saltar mientras se desliza corta la inercia de golpe (tirón). Si no (scroll
 * automático, rueda, teclado), salta en el momento. Y si se llega cerca de un extremo (un deslizamiento
 * muy rápido), salta siempre en el momento: hay dos copias de margen por cada lado.
 */
export function InfiniteGallery({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const copies = el.querySelectorAll<HTMLElement>("[data-gallery-copy]");
    const real = el.querySelector<HTMLElement>("[data-gallery-real]");
    if (copies.length < 3 || !real) return;
    const top = (n: HTMLElement) => n.getBoundingClientRect().top + window.scrollY;
    const desktop = window.matchMedia("(min-width: 1024px)");
    // Donde empieza la de verdad (a 95/120 px del borde de arriba) y lo que mide cada copia. Se miden
    // una vez y solo se vuelven a medir si cambia el tamaño (ResizeObserver, abajo): medir en cada
    // scroll obligaba al navegador a recalcular la página entera en cada fotograma.
    let startY = 0;
    let periodY = 0;
    const measure = () => {
      startY = top(real) - (desktop.matches ? 95 : 120);
      periodY = top(copies[1]) - top(copies[0]);
    };
    measure();
    const start = () => startY;
    const period = () => periodY;
    const resize = new ResizeObserver(measure);
    resize.observe(el);

    // Al entrar. Se repite en los dos fotogramas siguientes: al entrar desde otra página, Next.js sube
    // la página arriba del todo justo después (y el móvil a veces recoloca el scroll al cargar).
    // Si la página ya viene dentro de la galería (al recargar), se deja donde estaba.
    const place = () => {
      const s = start();
      if (Math.abs(window.scrollY - s) > period()) window.scrollTo(0, s);
    };
    place();
    let f2 = 0;
    const f1 = requestAnimationFrame(() => {
      place();
      f2 = requestAnimationFrame(place);
    });

    const jump = () => {
      const p = period();
      if (!(p > 0)) return;
      const off = window.scrollY - start();
      const by = off < -p / 2 ? p : off > p / 2 ? -p : 0;
      if (!by) return;
      window.scrollTo(0, window.scrollY + by);
      window.dispatchEvent(new CustomEvent(GALLERY_JUMP, { detail: by }));
    };

    let touching = false;
    let touchedAt = -Infinity;
    let timer = 0;
    const onTouchMove = () => {
      touching = true;
    };
    const onTouchEnd = () => {
      touching = false;
      touchedAt = performance.now();
    };
    const onScroll = () => {
      window.clearTimeout(timer);
      const nearEdge = window.scrollY < 50 || window.scrollY > document.documentElement.scrollHeight - window.innerHeight - 50;
      // El dedo la está moviendo o se desliza por su inercia (hasta 2,5 s después de soltar).
      const finger = touching || performance.now() - touchedAt < 2500;
      if (nearEdge || !finger) jump();
      else timer = window.setTimeout(jump, 300);
    };
    const opts = { passive: true } as const;
    window.addEventListener("scroll", onScroll, opts);
    window.addEventListener("touchmove", onTouchMove, opts);
    window.addEventListener("touchend", onTouchEnd, opts);
    window.addEventListener("touchcancel", onTouchEnd, opts);
    return () => {
      resize.disconnect();
      cancelAnimationFrame(f1);
      cancelAnimationFrame(f2);
      window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
    };
  }, []);

  return <div ref={ref}>{children}</div>;
}
