"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Escenario de la home (components/HomeGallery.tsx). La tira de fotos sube sola sin parar y,
 * además, se puede mover a mano en los dos sentidos: con la rueda o el trackpad en escritorio y
 * arrastrando con el dedo en el móvil (con inercia al soltar). Sigue siendo infinita hacia arriba
 * y hacia abajo. Al soltar, vuelve a subir sola.
 *
 * El movimiento lo lleva aquí JavaScript (antes era una animación de CSS, que sigue mientras
 * carga la página: al empezar, se continúa desde donde iba, sin salto).
 * Con «reducir movimiento» no sube sola, pero se puede mover igual a mano.
 *
 * `clickable` (sin drop anunciado): un clic (o toque sin arrastrar) en cualquier sitio lleva a la
 * tienda.
 */
export function HomeStage({
  clickable,
  style,
  children,
}: {
  clickable: boolean;
  style: React.CSSProperties;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  const moved = useRef(false); // el último toque fue un arrastre (no cuenta como clic)
  // Por dónde iba la tira al salir de la home. Next.js guarda la home oculta al navegar y, al volver
  // (también con «atrás»), este efecto se monta de nuevo: sigue desde ahí.
  const position = useRef<number | null>(null);
  const router = useRouter();

  useEffect(() => {
    const stage = ref.current;
    const track = stage?.querySelector<HTMLElement>(".home-track");
    const set = track?.querySelector<HTMLElement>(".home-set");
    if (!stage || !track || !set) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Dónde iba: al volver a la home, donde se quedó; la primera vez, donde iba la animación de
    // CSS (que corre mientras carga la página), para seguir desde ahí sin salto.
    const m = new DOMMatrixReadOnly(getComputedStyle(track).transform);
    let offset = position.current ?? -m.m42;
    track.style.animation = "none";
    track.style.willChange = "auto";

    // En vez de mover la tira entera (decenas de miles de px de alto: al moverla rápido a mano el
    // navegador no llegaba a pintarla y parpadeaba), se mueve cada foto por separado y solo las
    // que se ven. Basta con una copia de la tira: cada foto, al salir por arriba, vuelve a entrar
    // por abajo (y al revés).
    track.querySelectorAll<HTMLElement>(".home-set").forEach((s, i) => {
      if (i > 0) s.style.display = "none";
    });
    track.style.transform = "none";
    const items = [...set.querySelectorAll<HTMLElement>(".home-item")];
    // Todas visibles al empezar (se ocultan las que quedan fuera en el primer fotograma). Al volver
    // a la home, las fotos conservan el estilo de la vez anterior: las que estaban fuera de la
    // pantalla seguían ocultas y, como aquí se daban por visibles, no se volvían a enseñar
    // (quedaban huecos vacíos).
    items.forEach((el) => (el.style.visibility = ""));
    let tops: number[] = [];
    let heights: number[] = [];

    let loop = set.offsetHeight; // lo que mide una vuelta
    let view = stage.clientHeight;
    let speed = 0; // px/s de la subida sola
    const measure = () => {
      loop = set.offsetHeight;
      view = stage.clientHeight;
      tops = items.map((el) => el.offsetTop);
      heights = items.map((el) => el.offsetHeight);
      const dur = parseFloat(getComputedStyle(stage).getPropertyValue("--dur")) || 60;
      speed = reduce ? 0 : loop / dur;
    };
    measure();
    const shown = items.map(() => true);

    let pending = 0; // rueda: lo que falta por mover (se reparte en varios fotogramas, suave)
    let velocity = 0; // inercia al soltar el dedo (px/s)
    let dragging = false;
    let last = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const dt = Math.min(64, now - last) / 1000;
      last = now;
      if (!dragging) {
        const step = pending * Math.min(1, dt * 12);
        pending -= step;
        offset += speed * dt + step + velocity * dt;
        velocity *= Math.pow(0.04, dt); // se frena poco a poco
        if (Math.abs(velocity) < 5) velocity = 0;
      }
      if (loop > 0) {
        offset = ((offset % loop) + loop) % loop;
        for (let i = 0; i < items.length; i++) {
          const h = heights[i];
          // Posición en pantalla, dentro de una vuelta: de -alto (asomando por arriba) a loop-alto.
          let y = (((tops[i] - offset) % loop) + loop) % loop;
          if (y > loop - h) y -= loop;
          const visible = y < view && y > -h;
          const el = items[i];
          if (visible) {
            el.style.transform = `translate3d(0, ${y - tops[i]}px, 0)`;
            if (!shown[i]) el.style.visibility = "";
          } else if (shown[i]) {
            el.style.visibility = "hidden";
          }
          shown[i] = visible;
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      pending += e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * stage.clientHeight : e.deltaY;
    };
    let y = 0;
    let t = 0;
    let startY = 0;
    const onTouchStart = (e: TouchEvent) => {
      dragging = true;
      velocity = 0;
      pending = 0;
      y = startY = e.touches[0].clientY;
      t = performance.now();
      moved.current = false;
    };
    const onTouchMove = (e: TouchEvent) => {
      const ny = e.touches[0].clientY;
      const nt = performance.now();
      const dy = y - ny;
      offset += dy;
      if (nt > t) velocity = (dy / (nt - t)) * 1000;
      y = ny;
      t = nt;
      if (Math.abs(ny - startY) > 8) moved.current = true;
    };
    const onTouchEnd = () => {
      dragging = false;
      if (performance.now() - t > 100) velocity = 0; // se paró antes de soltar: sin inercia
    };

    stage.addEventListener("wheel", onWheel, { passive: false });
    stage.addEventListener("touchstart", onTouchStart, { passive: true });
    stage.addEventListener("touchmove", onTouchMove, { passive: true });
    stage.addEventListener("touchend", onTouchEnd);
    stage.addEventListener("touchcancel", onTouchEnd);
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(frame);
      position.current = offset;
      stage.removeEventListener("wheel", onWheel);
      stage.removeEventListener("touchstart", onTouchStart);
      stage.removeEventListener("touchmove", onTouchMove);
      stage.removeEventListener("touchend", onTouchEnd);
      stage.removeEventListener("touchcancel", onTouchEnd);
      window.removeEventListener("resize", measure);
    };
  }, []);

  const go = () => router.push("/tienda");
  return (
    <section
      ref={ref}
      className={`home-stage ${clickable ? "cursor-pointer" : ""}`}
      style={style}
      {...(clickable && {
        role: "link",
        tabIndex: 0,
        "aria-label": "Ir a la tienda",
        onClick: () => {
          if (moved.current) {
            moved.current = false;
            return;
          }
          go();
        },
        onKeyDown: (e: React.KeyboardEvent) => {
          if (e.key === "Enter") go();
        },
      })}
    >
      {children}
    </section>
  );
}
