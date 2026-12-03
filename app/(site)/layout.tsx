import type { Metadata, Viewport } from "next";
import { Lora } from "next/font/google";
import { SITE_DESCRIPTION, SITE_NAME, siteUrl } from "@/lib/seo";
import { Header } from "@/components/Header";
import { HeaderTone } from "@/components/HeaderTone";
import { CookieBanner } from "@/components/CookieBanner";
import { ConsentScripts } from "@/components/ConsentScripts";
import "../globals.css";

// Tipografía de la web: Lora (Google Fonts, licencia libre; next/font la descarga en el build y la
// sirve la propia web, sin pedir nada a Google al visitarla). Fuente variable: de 400 a 700 en un
// archivo (el texto, a 400; los enlaces de los textos, a 600). «block»: mientras carga, el texto
// espera invisible un instante en vez de salir con otra fuente.
const lora = Lora({
  subsets: ["latin"],
  variable: "--font-lora",
  display: "block",
});

// La página llega hasta los bordes de la pantalla (también bajo el notch / Dynamic Island y la
// barra de Safari abajo): en la home las fotos se ven pasar por detrás. La cabecera, el menú, el
// carrito y el pie dejan el hueco del notch y de la barra con env(safe-area-inset-*).
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

// SEO por defecto; cada página añade lo suyo (lib/seo.ts). Títulos «Página – Cousas».
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: SITE_NAME,
    template: `%s – ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: { siteName: SITE_NAME, type: "website", locale: "es_ES" },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`h-full antialiased ${lora.variable}`}>
      <body className="min-h-full flex flex-col font-sans">
        <Header />
        <HeaderTone />
        <main className="flex-1">{children}</main>
        {/* Arranque (zoom de los campos en iPhone): public/boot.js. */}
        <script async src="/boot.js" />
        <CookieBanner />
        <ConsentScripts />
      </body>
    </html>
  );
}
