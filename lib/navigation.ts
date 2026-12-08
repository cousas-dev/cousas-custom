// Enlaces del menú y del pie (diseño de Figma). Más adelante se podrán editar desde el Studio
// (Apariencia → Menús), como en Tatsmood.

export type NavLink = { label: string; href: string; external?: boolean };

/** Menú principal (botón «Menu» de la cabecera). */
export const MAIN_MENU: NavLink[] = [
  { label: "Tienda", href: "/tienda" },
  { label: "Encargos", href: "/encargos" },
  { label: "Sobre mí", href: "/sobre-mi" },
  // Prueba para Claudia: la home con las fotos más grandes (quitar cuando se decida).
  { label: "Home 2", href: "/home-2" },
];

/** Pie: redes sociales (rellenar las direcciones reales). */
export const SOCIAL_LINKS: NavLink[] = [
  { label: "Instagram", href: "https://www.instagram.com/c.o.u.s.a.s/", external: true },
  { label: "TikTok", href: "https://www.tiktok.com/@cvidasan", external: true },
  { label: "YouTube", href: "https://www.youtube.com/@cvidasan", external: true },
];

/** Pie: páginas legales. */
export const LEGAL_LINKS: NavLink[] = [
  { label: "Aviso Legal", href: "/aviso-legal" },
  { label: "Política de Cookies", href: "/politica-de-cookies" },
  { label: "Términos y condiciones", href: "/terminos-y-condiciones" },
];
