"use client";

import { usePathname } from "next/navigation";

/**
 * Lo de dentro no sale en la home (el pie: en la home solo están las fotos). Se decide por la
 * dirección y no con CSS: al salir de la home, Next.js deja la home guardada (oculta) en la página
 * para volver rápido con «Atrás», y una regla de CSS que mirara si está la home seguía escondiendo el
 * pie en las demás páginas.
 */
export function HideOnHome({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  // También en «Home 2» (la prueba de la home con las fotos más grandes).
  return path === "/" || path === "/home-2" ? null : <>{children}</>;
}
