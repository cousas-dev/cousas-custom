import type { Metadata } from "next";
import Link from "next/link";
import { Geist } from "next/font/google";
import { ArrowLink } from "@/components/Arrow";
import { MessagePage } from "@/components/MessagePage";
import "./globals.css";

// Direcciones que no existen (fuera de la tienda y del Studio no hay un layout común, ver
// next.config.ts). Las fichas o páginas que no existen usan app/(site)/not-found.tsx, con cabecera.
// Aquí, la misma letra y composición, con el logo arriba (sin cabecera ni pie completos).
export const metadata: Metadata = { title: "No encontrada – Cousas", robots: { index: false } };

const geist = Geist({ subsets: ["latin"], weight: "400", display: "swap" });

export default function GlobalNotFound() {
  return (
    <html lang="es" className={`site ${geist.className}`} suppressHydrationWarning>
      <body>
        <header className="page-grid relative h-[var(--header-h)] items-center">
          <Link href="/" aria-label="Cousas – inicio" className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
            {/* eslint-disable-next-line @next/next/no-img-element -- SVG del logo */}
            <img src="/logo-cousas-negro.svg" alt="Cousas" width={90} height={33} className="block h-auto w-[90px]" />
          </Link>
        </header>
        <main>
          <MessagePage title="No encontrada">
            <p>Esta página no existe o ya no está disponible.</p>
            <ArrowLink href="/">Volver al inicio</ArrowLink>
          </MessagePage>
        </main>
      </body>
    </html>
  );
}
