import type { Metadata, Viewport } from "next";
import "../globals.css";

// Panel de la tienda (/admin): su propio <html>, sin la cabecera, el pie ni el banner de cookies
// de la web, y con su propio estilo (components/admin/ui.ts). Nunca en buscadores.
export const metadata: Metadata = {
  title: { default: "Pedidos – Cousas", template: "%s – Cousas" },
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

const SYSTEM_FONT =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Ubuntu, Arial, sans-serif";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className="h-full antialiased">
      <body className="min-h-full bg-[#f7f7f7] text-[14px] leading-[20px] text-[#111111]" style={{ fontFamily: SYSTEM_FONT }}>
        {/* En un <div>: los estilos de la web para «body > header» no deben tocar la cabecera del panel. */}
        <div className="min-h-svh">{children}</div>
        {/* Como en la web: en iPhone/iPad, sin el zoom al tocar un campo (la contraseña, el
            seguimiento…), que tienen menos de 16 px (public/boot.js). */}
        <script async src="/boot.js" />
      </body>
    </html>
  );
}
