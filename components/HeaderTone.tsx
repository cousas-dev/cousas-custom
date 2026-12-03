"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Cabecera clara sobre fondos oscuros: cuando la franja de la cabecera pasa por encima de algo
 * marcado con `data-fondo-oscuro` (el banner de encargos de la ficha, o la barra del bloque final
 * cuando su foto es oscura), los elementos de la cabecera que quedan encima de él (Menu, logo,
 * Carrito) se ven en blanco (data-claro, globals.css). Se mira con un
 * IntersectionObserver recortado a la franja de la cabecera: sin escuchar el scroll. No pinta nada.
 */
export function HeaderTone() {
  const pathname = usePathname();

  useEffect(() => {
    const header = document.querySelector<HTMLElement>("body > header");
    if (!header) return;
    let bars: HTMLElement[] = [];
    const visible = new Set<Element>();
    // Cada elemento de la cabecera (Menu, logo, Carrito) se pone en blanco solo si queda encima
    // (en horizontal) de algún fondo oscuro que esté detrás de la cabecera.
    const items = [...header.querySelectorAll<HTMLElement>("[data-header-item]")];
    const update = () => {
      const zones = [...visible].map((el) => el.getBoundingClientRect());
      for (const item of items) {
        const r = item.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const over = zones.some((z) => cx >= z.left && cx <= z.right);
        if (over) item.setAttribute("data-claro", "");
        else item.removeAttribute("data-claro");
      }
    };
    let observer: IntersectionObserver | null = null;
    const observe = () => {
      observer?.disconnect();
      visible.clear();
      // Se vuelve a buscar cada vez: la página nueva puede terminar de pintarse un poco después.
      bars = [...document.querySelectorAll<HTMLElement>("[data-fondo-oscuro]")];
      update();
      if (bars.length === 0) return;
      // Solo cuenta lo que está detrás de la cabecera: se recorta la vista a su franja (arriba).
      const h = header.offsetHeight;
      observer = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            if (e.isIntersecting) visible.add(e.target);
            else visible.delete(e.target);
          }
          update();
        },
        { rootMargin: `0px 0px -${Math.max(0, window.innerHeight - h / 2)}px 0px` },
      );
      bars.forEach((b) => observer!.observe(b));
    };
    observe();
    const retries = [setTimeout(observe, 300), setTimeout(observe, 1200)];
    window.addEventListener("resize", observe);
    return () => {
      retries.forEach(clearTimeout);
      window.removeEventListener("resize", observe);
      observer?.disconnect();
      items.forEach((i) => i.removeAttribute("data-claro"));
    };
  }, [pathname]);

  return null;
}
