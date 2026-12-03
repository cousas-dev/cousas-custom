import type { Metadata } from "next";
import { Lora } from "next/font/google";
import Link from "next/link";
import "./globals.css";

// Direcciones que no existen (fuera de la tienda y del Studio no hay un layout común, ver
// next.config.ts). Las fichas o páginas que no existen usan app/(site)/not-found.tsx, con cabecera.
const lora = Lora({ subsets: ["latin"], variable: "--font-lora", display: "block" });

export const metadata: Metadata = { title: "No encontrada – Cousas", robots: { index: false } };

export default function GlobalNotFound() {
  return (
    <html lang="es" className={`h-full antialiased ${lora.variable}`}>
      <body className="min-h-full font-sans">
        <div className="page-grid items-start pb-[var(--page-bottom)] pt-[var(--content-top)]">
          <h1 className="page-title col-span-2 text-lg lg:col-span-2">No encontrada</h1>
          <div className="col-span-4 col-start-3 lg:col-span-5 lg:col-start-3">
            <p>Esta página no existe o ya no está disponible.</p>
            <Link href="/" className="link mt-[1.2em] inline-block">
              Volver al inicio
            </Link>
          </div>
        </div>
      </body>
    </html>
  );
}
