import type { Metadata, Viewport } from "next";
import { paragon } from "@/app/fonts/paragon";
import "../globals.css";

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#f7f5ef" };
export const metadata: Metadata = { title: "Cousas", robots: { index: false, follow: false } };

/** Página de acceso a la web en privado (/acceso): sola, sin cabecera, pie ni aviso de cookies. */
export default function GateLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`site ${paragon.className}`} suppressHydrationWarning>
      <body>
        {children}
        {/* Como en el resto de la web: en iPhone/iPad, sin zoom al tocar la contraseña (public/boot.js). */}
        <script async src="/boot.js" />
      </body>
    </html>
  );
}
