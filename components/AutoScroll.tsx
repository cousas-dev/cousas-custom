"use client";

import { useEffect, useRef } from "react";

const SPEED = 70; // px por segundo
const IDLE = 150; // ms sin movimiento de la persona para seguir sola
const RAMP = 700; // ms en recuperar la velocidad (arranca suave, sin tirón)

/**
 * Scroll automático de la home: la página baja sola mientras pasan las fotos. Mientras la persona
 * hace scroll (rueda, dedo, teclado o barra) le deja hacer, y en cuanto para, sigue sola enseguida
 * desde donde esté, cogiendo velocidad poco a poco (sin quedarse parada un rato ni dar un tirón).
 * Con el dedo apoyado en la pantalla no se mueve. Se para al final de las fotos (`children` marca
 * hasta dónde). Si el sistema pide «reducir movimiento», no se mueve.
 */
export function AutoScroll({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    let last = 0;
    let pos = window.scrollY;
    let activeUntil = performance.now() + 800; // un momento quieta al entrar
    let touching = false;
    let ownScroll = false;

    const user = () => {
      activeUntil = performance.now() + IDLE;
    };
    const onTouchStart = () => {
      touching = true;
      user();
    };
    const onTouchEnd = () => {
      touching = false;
      user();
    };
    // Un scroll que no viene de aquí (rueda, inercia del dedo, barra, teclado…).
    const onScroll = () => {
      if (ownScroll) {
        ownScroll = false;
        return;
      }
      user();
    };

    const tick = (now: number) => {
      const dt = last ? Math.min(now - last, 100) : 0;
      last = now;
      const el = ref.current;
      if (el && !touching && now >= activeUntil) {
        const end = el.getBoundingClientRect().bottom + window.scrollY - window.innerHeight;
        if (Math.abs(pos - window.scrollY) > 2) pos = window.scrollY; // la persona lo movió
        const speed = SPEED * Math.min(1, (now - activeUntil) / RAMP);
        if (pos < end) {
          pos = Math.min(end, pos + (speed * dt) / 1000);
          ownScroll = true;
          window.scrollTo(0, pos);
        }
      } else {
        pos = window.scrollY;
      }
      frame = requestAnimationFrame(tick);
    };

    const opts = { passive: true } as const;
    window.addEventListener("wheel", user, opts);
    window.addEventListener("keydown", user);
    window.addEventListener("touchstart", onTouchStart, opts);
    window.addEventListener("touchend", onTouchEnd, opts);
    window.addEventListener("touchcancel", onTouchEnd, opts);
    window.addEventListener("scroll", onScroll, opts);
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("wheel", user);
      window.removeEventListener("keydown", user);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return <div ref={ref}>{children}</div>;
}
