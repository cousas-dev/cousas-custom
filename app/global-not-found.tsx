import type { Metadata } from "next";
import { paragon } from "@/app/fonts/paragon";
import { ArrowLink } from "@/components/Arrow";
import { CookieBanner } from "@/components/CookieBanner";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { CenteredMessage } from "@/components/CenteredMessage";
import "./globals.css";

// Direcciones que no existen (fuera de la tienda y del Studio no hay un layout común, ver
// next.config.ts). Las fichas o páginas que no existen usan app/(site)/not-found.tsx. Las dos, igual:
// cabecera, el mensaje en el centro de la pantalla y el pie.
export const metadata: Metadata = { title: "No encontrada – Cousas", robots: { index: false } };

export default function GlobalNotFound() {
  return (
    <html lang="es" className={`site ${paragon.className}`} suppressHydrationWarning>
      <body>
        <Header />
        <main>
          <CenteredMessage title="No encontrada">
            <p>Esta página no existe o ya no está disponible.</p>
            <ArrowLink href="/">Volver al inicio</ArrowLink>
          </CenteredMessage>
        </main>
        <Footer />
        <CookieBanner />
      </body>
    </html>
  );
}
