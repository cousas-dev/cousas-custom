/**
 * Transición entre páginas: el contenido de cada página entra con un fundido (de transparente a
 * visible). Una plantilla («template») se vuelve a montar en cada cambio de página, así que la
 * animación se repite al navegar. Solo cambia la opacidad (no transform): así no se rompe nada que
 * vaya fijo o pegado (sticky, la barra de compra del móvil, la capa del drop). La cabecera y el pie
 * no se funden (están fuera, en el layout). Con «reducir movimiento», sin fundido (globals.css).
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-fade">{children}</div>;
}
