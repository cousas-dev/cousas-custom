"use client";

import { useEffect, useRef } from "react";
import { GALLERY_JUMP } from "./InfiniteGallery";

const SPEED = 70; // px por segundo (velocidad normal; al cargar ya va a esta velocidad)
const QUIET = 150; // ms sin ningún scroll de la persona (ni inercia) para seguir sola
const QUIET_TOUCH = 450; // en el móvil, más: la inercia del dedo acaba muy despacio
const BLEND = 1400; // ms en los que, tras un scroll de la persona, recupera su velocidad poco a poco

/**
 * Scroll automático de la home: la página baja sola, a velocidad constante, desde que carga. Mientras
 * la persona hace scroll (rueda, dedo, inercia del dedo o arrastrando la barra) le deja
 * hacer, y cuando la página lleva un momento quieta sigue sola desde donde esté, cogiendo velocidad
 * poco a poco (curva suave). No baja más allá del final de las fotos (`children`), aunque con la galería infinita no llega a él. Si el
 * sistema pide «reducir movimiento», no se mueve.
 *
 * Cómo sabe que el scroll es de la persona: guarda dónde dejó la página la última vez que la movió
 * ella misma; cualquier scroll que la deje en otro sitio no es suyo (dedo, inercia, rueda, saltos de
 * salvo los saltos de la galería infinita, que avisa InfiniteGallery) y espera a que pare. Antes se miraba si la página se movía «más de 1 px entre
 * fotogramas», y el final de la inercia del dedo (más lento que eso) no se detectaba: el automático
 * arrancaba mientras la página aún se deslizaba hacia arriba y se peleaban (temblaba / tirones).
 */
export function AutoScroll({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const quiet = window.matchMedia("(pointer: coarse)").matches ? QUIET_TOUCH : QUIET;
    let frame = 0;
    let last = 0;
    let pos = window.scrollY; // posición exacta (con decimales) que lleva el automático
    let own = NaN; // scrollY en que lo dejó el automático la última vez
    let waitUntil = 0;
    let resumeFrom = -Infinity; // cuándo volvió a moverse sola tras un scroll de la persona
    let holding = false; // dedo arrastrando la página

    const wait = () => {
      waitUntil = performance.now() + quiet;
      resumeFrom = waitUntil;
    };
    // El dedo para el automático cuando empieza a ARRASTRAR (touchmove), no al tocar: un toque
    // (p. ej. en una foto para ir a la tienda) no lo para, así la página no se queda quieta mientras
    // carga la tienda. Con el ratón no hace falta nada: la rueda y la barra ya generan scroll.
    const onDrag = () => {
      holding = true;
      wait();
    };
    const onRelease = () => {
      if (!holding) return;
      holding = false;
      wait();
    };
    const onScroll = () => {
      if (Math.abs(window.scrollY - own) >= 0.5) wait(); // no es nuestro: esperar a que pare
    };
    // En la home no se hace scroll con el teclado (flechas, espacio, Av/Re Pág, Inicio, Fin): solo con
    // el ratón o el dedo. Fuera de los campos de texto (en la home no hay, pero por si acaso).
    const SCROLL_KEYS = new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " ", "Spacebar"]);
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t?.closest("input, textarea, select, [contenteditable]")) return;
      if (SCROLL_KEYS.has(e.key)) e.preventDefault();
    };
    // Salto de la galería infinita (InfiniteGallery): no es de la persona, se sigue sin parar.
    const onJump = (e: Event) => {
      pos += (e as CustomEvent<number>).detail;
      own = window.scrollY;
    };

    const tick = (now: number) => {
      const dt = last ? Math.min(now - last, 100) : 0;
      last = now;
      const el = ref.current;
      if (el && !holding && now >= waitUntil) {
        // Hasta que el final de las fotos llega al final de la pantalla.
        const end = el.getBoundingClientRect().bottom + window.scrollY - window.innerHeight;
        if (Math.abs(pos - window.scrollY) >= 1) pos = window.scrollY; // se movió por otra cosa
        // Tras un scroll de la persona: de 0 a la velocidad normal con una curva suave (ease-in-out).
        const t = Math.min(1, (now - resumeFrom) / BLEND);
        const speed = SPEED * (t < 1 ? t * t * (3 - 2 * t) : 1);
        if (pos < end) {
          pos = Math.min(end, pos + (speed * dt) / 1000);
          window.scrollTo(0, pos);
          own = window.scrollY; // donde la ha dejado de verdad (el navegador puede redondear)
        }
      } else {
        pos = window.scrollY;
      }
      frame = requestAnimationFrame(tick);
    };

    const opts = { passive: true } as const;
    window.addEventListener("wheel", wait, opts);
    window.addEventListener(GALLERY_JUMP, onJump);
    window.addEventListener("keydown", onKey);
    window.addEventListener("touchmove", onDrag, opts);
    window.addEventListener("touchend", onRelease, opts);
    window.addEventListener("touchcancel", onRelease, opts);
    window.addEventListener("scroll", onScroll, opts);
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("wheel", wait);
      window.removeEventListener(GALLERY_JUMP, onJump);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("touchmove", onDrag);
      window.removeEventListener("touchend", onRelease);
      window.removeEventListener("touchcancel", onRelease);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return <div ref={ref}>{children}</div>;
}
