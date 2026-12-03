"use client";

import { useEffect } from "react";

/**
 * Mientras la home está en pantalla, pone la clase `is-home` en <html>: sin pie y sin scroll
 * manual (globals.css, «Home»). Al salir de la home se quita. Next.js guarda la página anterior
 * oculta para volver rápido, pero al ocultarla también deshace este efecto, así que el resto de
 * páginas siempre tienen su scroll.
 */
export function HomeLock() {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("is-home");
    return () => root.classList.remove("is-home");
  }, []);
  return null;
}
