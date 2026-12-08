"use client";

import { useEffect } from "react";

/** Distancia (por debajo de la pantalla) a la que se empieza a pedir cada foto. */
const AHEAD = "0px 0px 3000px 0px";

/**
 * Móvil: las fotos marcadas con `lazyOnMobile` (components/Picture.tsx) llegan con una imagen
 * vacía y se piden cuando quedan a 3000 px de la pantalla (unas cuatro pantallas antes de verlas),
 * así no compiten al cargar la página con las de arriba y aun así ya están al llegar. Vigila
 * también las que aparecen al cambiar de página. En escritorio no hace nada (allí se piden al
 * cargar, como siempre: el <source> del móvil no aplica y cambiarlo no pide nada).
 */
export function MobileLazyPhotos() {
  useEffect(() => {
    const show = (source: HTMLSourceElement) => {
      const srcset = source.dataset.lazySrcset;
      if (!srcset) return;
      if (source.dataset.lazySizes) source.sizes = source.dataset.lazySizes;
      source.srcset = srcset;
      delete source.dataset.lazySrcset;
    };
    // Lo que se vigila: una fila que se desliza de lado entera (data-lazy-group: filas de productos,
    // fotos de Encargos en el móvil; lo de la derecha queda fuera de la pantalla por el lado y no «se
    // acercaría» al bajar: se pide todo con la fila) o la foto.
    const targetOf = (s: HTMLSourceElement) => s.closest("[data-lazy-group]") ?? s.parentElement?.querySelector("img") ?? null;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          io.unobserve(e.target);
          const t = e.target;
          if (t instanceof HTMLImageElement) {
            const s = t.parentElement?.querySelector<HTMLSourceElement>("source[data-lazy-srcset]");
            if (s) show(s);
          } else t.querySelectorAll<HTMLSourceElement>("source[data-lazy-srcset]").forEach(show);
        }
      },
      { rootMargin: AHEAD },
    );
    const watch = (root: ParentNode) => {
      root.querySelectorAll<HTMLSourceElement>("source[data-lazy-srcset]").forEach((s) => {
        const t = targetOf(s);
        if (t) io.observe(t); // observar dos veces lo mismo no hace nada
        else show(s);
      });
    };
    watch(document);
    const mo = new MutationObserver((list) => {
      for (const m of list) m.addedNodes.forEach((n) => n instanceof Element && watch(n));
    });
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, []);
  return null;
}
