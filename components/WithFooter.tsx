import { Footer } from "./Footer";

/**
 * Páginas cortas (Sobre mí, legales, 404, gracias y error del pedido): el contenido y, debajo, el
 * pie. Juntos miden al menos la pantalla: si el contenido cabe, el pie queda abajo del todo y no
 * hay scroll. (La home no tiene pie.)
 * El pie va en cada página y no en app/layout.tsx: Next.js guarda montadas (ocultas) las páginas
 * ya visitadas, así que un pie común no podía saber con certeza qué página se está viendo.
 */
export function WithFooter({
  children,
  stickyFooter = false,
  dark = false,
}: {
  children: React.ReactNode;
  /**
   * Escritorio: el pie siempre a la vista, pegado abajo de la pantalla (con el fondo crema), aunque
   * la pantalla sea baja y el contenido no quepa: el contenido pasa por detrás al hacer scroll
   * (Encargos).
   */
  stickyFooter?: boolean;
  /** Fondo crema oscuro (el color del jarrón) en vez del crema de la web (Encargos). */
  dark?: boolean;
}) {
  return (
    <div data-with-footer className={`flex min-h-svh flex-col ${dark ? "bg-background-dark" : ""}`}>
      <div className="flex flex-1 flex-col">{children}</div>
      <div className={stickyFooter ? `lg:sticky lg:bottom-0 lg:z-10 ${dark ? "lg:bg-background-dark" : "lg:bg-background"}` : undefined}>
        <Footer />
      </div>
    </div>
  );
}
