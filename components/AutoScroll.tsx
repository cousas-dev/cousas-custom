"use client";

import { useEffect, useRef } from "react";

const SPEED = 70; // px por segundo, siempre la misma (sin acelerar ni frenar)
const IDLE = 150; // ms sin rueda ni teclado para seguir sola
const AFTER_TOUCH = 600; // ms tras soltar el dedo (la página aún se desliza un poco por la inercia)

/**
 * Scroll automático de la home: la página baja sola, a velocidad constante, desde que carga. Mientras
 * la persona hace scroll (rueda, teclado, dedo apoyado o arrastrando la barra) le deja hacer, y en
 * cuanto para, sigue sola desde donde esté. Los saltos que hace la página por su cuenta (colocar la
 * home, InfiniteUp) no la paran. Se para al final de las fotos (`children` marca hasta dónde). Si el
 * sistema pide «reducir movimiento», no se mueve.
 */
export function AutoScroll({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    let last = 0;
    let pos = window.scrollY;
    let waitUntil = 0;
    let holding = false; // dedo en la pantalla o botón del ratón pulsado (p. ej. arrastrando la barra)

    const wait = (ms: number) => {
      waitUntil = performance.now() + ms;
    };
    const onWheelOrKey = () => wait(IDLE);
    const onHold = () => {
      holding = true;
    };
    const onTouchEnd = () => {
      holding = false;
      wait(AFTER_TOUCH);
    };
    const onMouseUp = () => {
      holding = false;
      wait(IDLE);
    };

    const tick = (now: number) => {
      const dt = last ? Math.min(now - last, 100) : 0;
      last = now;
      const el = ref.current;
      if (el && !holding && now >= waitUntil) {
        // Hasta que el final de las fotos llega al final de la pantalla.
        const end = el.getBoundingClientRect().bottom + window.scrollY - window.innerHeight;
        if (Math.abs(pos - window.scrollY) > 2) pos = window.scrollY; // se movió por otra cosa
        if (pos < end) {
          pos = Math.min(end, pos + (SPEED * dt) / 1000);
          window.scrollTo(0, pos);
        }
      } else {
        pos = window.scrollY;
      }
      frame = requestAnimationFrame(tick);
    };

    const opts = { passive: true } as const;
    window.addEventListener("wheel", onWheelOrKey, opts);
    window.addEventListener("keydown", onWheelOrKey);
    window.addEventListener("touchstart", onHold, opts);
    window.addEventListener("touchend", onTouchEnd, opts);
    window.addEventListener("touchcancel", onTouchEnd, opts);
    window.addEventListener("mousedown", onHold, opts);
    window.addEventListener("mouseup", onMouseUp, opts);
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("wheel", onWheelOrKey);
      window.removeEventListener("keydown", onWheelOrKey);
      window.removeEventListener("touchstart", onHold);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
      window.removeEventListener("mousedown", onHold);
      window.removeEventListener("mouseup", onMouseUp);
    };
  }, []);

  return <div ref={ref}>{children}</div>;
}
