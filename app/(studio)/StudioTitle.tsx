"use client";

import { useEffect } from "react";

/**
 * Nombre de la pestaña del Studio con el mismo separador que la web («Producto – Cousas»): Sanity
 * lo escribe siempre con « | » (no se puede configurar), así que aquí se cambia cada vez que
 * Sanity lo actualiza.
 */
export function StudioTitle() {
  useEffect(() => {
    const fix = () => {
      if (document.title.includes(" | ")) document.title = document.title.replaceAll(" | ", " – ");
    };
    fix();
    const observer = new MutationObserver(fix);
    observer.observe(document.head, { subtree: true, childList: true, characterData: true });
    return () => observer.disconnect();
  }, []);
  return null;
}
