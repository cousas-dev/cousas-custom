"use client";

import { useEffect, useRef } from "react";
import { GALLERY_JUMP } from "./InfiniteGallery";

const SPEED = 75; // px por segundo (velocidad normal; al cargar ya va a esta velocidad)
const QUIET = 150; // ms sin scroll de la persona (ni inercia) para seguir sola
const QUIET_TOUCH = 300; // en el móvil, algo más: el final de la inercia del dedo llega a saltos
const BLEND = 700; // ms en los que recupera su velocidad (curva suave)

/**
 * Scroll automático de la home, lo más sencillo posible: la página baja sola a velocidad constante.
 * En cuanto la persona hace scroll (rueda, trackpad, dedo, inercia, barra) se aparta del todo y no
 * toca nada; cuando la página lleva un instante quieta, vuelve a bajar desde donde esté, cogiendo
 * velocidad con una curva suave. Nunca se mezcla con el scroll de la persona (mezclarlos daba
 * tirones, temblores o «escalones»).
 * No baja más allá del final de las fotos (`children`), aunque con la galería infinita no llega a él.
 * Si el sistema pide «reducir movimiento», no se mueve. En la home no se hace scroll con el teclado.
 *
 * Cómo sabe que el scroll es de la persona: guarda dónde dejó la página la última vez que la movió
 * él mismo; un scroll que la deja en otro sitio es de la persona (salvo los saltos de la galería
 * infinita, que avisa InfiniteGallery).
 */
export function AutoScroll({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const quiet = window.matchMedia("(pointer: coarse)").matches ? QUIET_TOUCH : QUIET;

    let frame = 0;
    let last = 0;
    let pos = window.scrollY; // posición exacta (con decimales) que lleva el automático
    let own = NaN; // dónde lo dejó el automático la última vez
    let holding = false; // dedo apoyado arrastrando la página
    let resumeAt = 0; // a partir de cuándo puede volver a moverla (tras un scroll de la persona)
    let paused = false; // la persona la ha movido: arranca de nuevo desde 0 al volver

    // Hasta dónde puede bajar (el final de las fotos en el final de la pantalla). Se mide una vez y al
    // cambiar el tamaño de la galería o de la ventana, no en cada fotograma.
    let end = Infinity;
    const measure = () => {
      const el = ref.current;
      if (el) end = el.getBoundingClientRect().bottom + window.scrollY - window.innerHeight;
    };
    measure();
    const resize = new ResizeObserver(measure);
    if (ref.current) resize.observe(ref.current);
    window.addEventListener("resize", measure);

    const userMoved = () => {
      paused = true;
      resumeAt = performance.now() + quiet;
    };
    // El dedo para el automático cuando empieza a ARRASTRAR (touchmove), no al tocar: un toque
    // (p. ej. en una foto para ir a la tienda) no lo para.
    // Con un panel abierto (menú, carrito) la página está bloqueada (lib/scroll-lock.ts): los toques
    // son del panel, no arrastran la página. Al pulsar una página del menú, el dedo se mueve un poco y
    // eso paraba el automático casi un segundo mientras cargaba la página nueva.
    const locked = () => document.documentElement.hasAttribute("data-scroll-locked");
    const onDrag = () => {
      if (locked()) return;
      holding = true;
      userMoved();
    };
    const onRelease = () => {
      if (!holding) return;
      holding = false;
      userMoved();
    };
    const onScroll = () => {
      if (Math.abs(window.scrollY - own) >= 1.5) userMoved();
    };
    // En la home no se hace scroll con el teclado (flechas, espacio, Av/Re Pág, Inicio, Fin).
    const SCROLL_KEYS = new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " ", "Spacebar"]);
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t?.closest("input, textarea, select, [contenteditable]")) return;
      if (SCROLL_KEYS.has(e.key)) e.preventDefault();
    };
    // Salto de la galería infinita (InfiniteGallery): no es de la persona, se sigue sin parar.
    const onJump = (e: Event) => {
      pos += (e as CustomEvent<number>).detail;
      own = pos;
    };

    const tick = (now: number) => {
      const dt = last ? Math.min(now - last, 100) : 0;
      last = now;
      if (holding || now < resumeAt) {
        // Lo mueve la persona: no se toca nada.
      } else {
        if (paused) {
          // Vuelve tras un scroll de la persona: desde donde esté.
          paused = false;
          pos = window.scrollY;
        }
        const t = Math.min(1, (now - resumeAt) / BLEND);
        const speed = SPEED * t * t * (3 - 2 * t);
        if (pos < end) {
          pos = Math.min(end, pos + (speed * dt) / 1000);
          window.scrollTo(0, pos);
          own = pos; // sin volver a leerla (leerla justo después obligaba a recalcular)
        }
      }
      frame = requestAnimationFrame(tick);
    };

    const opts = { passive: true } as const;
    window.addEventListener("wheel", userMoved, opts);
    window.addEventListener(GALLERY_JUMP, onJump);
    window.addEventListener("keydown", onKey);
    window.addEventListener("touchmove", onDrag, opts);
    window.addEventListener("touchend", onRelease, opts);
    window.addEventListener("touchcancel", onRelease, opts);
    window.addEventListener("scroll", onScroll, opts);
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("wheel", userMoved);
      window.removeEventListener(GALLERY_JUMP, onJump);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("touchmove", onDrag);
      window.removeEventListener("touchend", onRelease);
      window.removeEventListener("touchcancel", onRelease);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
      resize.disconnect();
    };
  }, []);

  return <div ref={ref}>{children}</div>;
}
