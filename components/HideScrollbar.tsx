"use client";

import { useLayoutEffect } from "react";

/**
 * Mientras se está en la página que lo lleva (la home), la barra de scroll del navegador no se ve
 * (se sigue pudiendo hacer scroll con la rueda, el dedo o el teclado). Se pone en <html> al entrar y
 * se quita al salir (globals.css, .hide-scrollbar).
 */
export function HideScrollbar() {
  useLayoutEffect(() => {
    document.documentElement.classList.add("hide-scrollbar");
    return () => document.documentElement.classList.remove("hide-scrollbar");
  }, []);
  return null;
}
