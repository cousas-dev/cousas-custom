"use client";

import { useEffect, useRef } from "react";

const SPEED = 75; // px por segundo
const QUIET = 150; // ms sin rueda de la persona para seguir sola
const QUIET_TOUCH = 300; // en el móvil, algo más tras soltar el dedo
const BLEND = 700; // ms en los que recupera su velocidad (curva suave)

/**
 * Movimiento automático de la home: la galería sube sola a velocidad constante.
 *
 * No mueve el scroll de la página: mueve la galería con una animación de `transform` que hace la
 * tarjeta gráfica (Web Animations). Antes movía el scroll en cada fotograma con JavaScript y en el
 * iPhone (Safari y Chrome, que usa el mismo motor) iba a tirones, como a 10 fotogramas por segundo:
 * allí el scroll lo lleva otro proceso y no se sincroniza bien fotograma a fotograma. Una animación de
 * `transform` va fluida en cualquier móvil, aunque la página esté ocupada cargando.
 *
 * La galería se repite (varias copias iguales, components/InfiniteGallery.tsx), así que la animación
 * sube exactamente una copia y vuelve a empezar: no se nota el salto. El scroll de la persona sigue
 * siendo el normal del navegador y se suma al movimiento (la galería infinita se encarga de él).
 *
 * Cuando la persona usa la rueda o arrastra con el dedo, la animación se para; cuando lleva un instante
 * sin tocar nada, vuelve a moverse cogiendo velocidad con una curva suave. Con un panel abierto
 * (menú, carrito) la página está bloqueada (lib/scroll-lock.ts): la galería sigue moviéndose sola, y
 * la rueda y los toques sobre el panel no la paran (no mueven la página).
 * Si el sistema pide «reducir movimiento», no se mueve. En la home no se hace scroll con el teclado.
 */
export function AutoScroll({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof el.animate !== "function") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const quiet = window.matchMedia("(pointer: coarse)").matches ? QUIET_TOUCH : QUIET;

    // Lo que mide una copia de la galería (la distancia entre el principio de dos copias seguidas),
    // sin contar el propio movimiento (offsetTop no tiene en cuenta los transform).
    const docTop = (n: HTMLElement) => {
      let y = 0;
      for (let e: HTMLElement | null = n; e; e = e.offsetParent as HTMLElement | null) y += e.offsetTop;
      return y;
    };
    const periodOf = () => {
      const copies = el.querySelectorAll<HTMLElement>("[data-gallery-copy], [data-gallery-real]");
      return copies.length > 1 ? docTop(copies[1]) - docTop(copies[0]) : 0;
    };

    let anim: Animation | null = null;
    let period = 0;
    // (Re)crea la animación si cambia lo que mide una copia, manteniendo por dónde iba.
    const setup = () => {
      const p = periodOf();
      if (!(p > 0) || Math.abs(p - period) < 0.5) return;
      const progress = anim && period ? ((anim.currentTime as number) || 0) / ((period / SPEED) * 1000) : 0;
      const rate = anim?.playbackRate ?? 1;
      const wasPaused = anim?.playState === "paused";
      anim?.cancel();
      period = p;
      anim = el.animate([{ transform: "translate3d(0,0,0)" }, { transform: `translate3d(0,${-p}px,0)` }], {
        duration: (p / SPEED) * 1000,
        iterations: Infinity,
        easing: "linear",
      });
      anim.currentTime = (progress % 1) * (p / SPEED) * 1000;
      anim.playbackRate = rate;
      if (wasPaused) anim.pause();
    };
    setup();
    const resize = new ResizeObserver(setup);
    resize.observe(el);

    // Parar y volver a arrancar (con una curva suave de la velocidad).
    let resumeTimer = 0;
    let ramp = 0;
    const stop = () => {
      cancelAnimationFrame(ramp);
      window.clearTimeout(resumeTimer);
      anim?.pause();
    };
    const resumeLater = (delay: number) => {
      window.clearTimeout(resumeTimer);
      resumeTimer = window.setTimeout(() => {
        if (!anim) return;
        const t0 = performance.now();
        anim.playbackRate = 0.001;
        anim.play();
        const step = (now: number) => {
          if (!anim) return;
          const t = Math.min(1, (now - t0) / BLEND);
          anim.playbackRate = Math.max(0.001, t * t * (3 - 2 * t));
          if (t < 1) ramp = requestAnimationFrame(step);
        };
        ramp = requestAnimationFrame(step);
      }, delay);
    };

    const locked = () => document.documentElement.hasAttribute("data-scroll-locked");
    // Rueda o dedo dentro de una zona con scroll propio (los detalles del aviso de cookies, la lista del
    // carrito: data-scroll-allow, con overscroll-contain): mueven esa zona, no la página.
    const inOwnScroll = (e: Event) => !!(e.target as Element | null)?.closest?.("[data-scroll-allow]");
    const onWheel = (e: WheelEvent) => {
      if (locked() || inOwnScroll(e)) return;
      stop();
      resumeLater(quiet);
    };
    // El dedo la para cuando empieza a ARRASTRAR (no al tocar: un toque en una foto para ir a la tienda
    // no la para) y sigue al rato de soltarlo.
    let holding = false;
    const onDrag = (e: TouchEvent) => {
      if (locked() || inOwnScroll(e)) return;
      holding = true;
      stop();
    };
    const onRelease = () => {
      if (!holding) return;
      holding = false;
      resumeLater(quiet);
    };
    // En la home no se hace scroll con el teclado (flechas, espacio, Av/Re Pág, Inicio, Fin).
    const SCROLL_KEYS = new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " ", "Spacebar"]);
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t?.closest("input, textarea, select, [contenteditable]")) return;
      if (SCROLL_KEYS.has(e.key)) e.preventDefault();
    };

    const opts = { passive: true } as const;
    window.addEventListener("wheel", onWheel, opts);
    window.addEventListener("keydown", onKey);
    window.addEventListener("touchmove", onDrag, opts);
    window.addEventListener("touchend", onRelease, opts);
    window.addEventListener("touchcancel", onRelease, opts);
    return () => {
      cancelAnimationFrame(ramp);
      window.clearTimeout(resumeTimer);
      resize.disconnect();
      anim?.cancel();
      anim = null;
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("touchmove", onDrag);
      window.removeEventListener("touchend", onRelease);
      window.removeEventListener("touchcancel", onRelease);
    };
  }, []);

  return (
    <div ref={ref} className="will-change-transform">
      {children}
    </div>
  );
}
