import type { Metadata, Viewport } from "next";
import { SITE_DESCRIPTION, SITE_NAME, siteUrl } from "@/lib/seo";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { HideOnHome } from "@/components/HideOnHome";
import { CookieBanner } from "@/components/CookieBanner";
import { ConsentScripts } from "@/components/ConsentScripts";
import { MobileLazyPhotos } from "@/components/MobileLazyPhotos";
import { paragon } from "@/app/fonts/paragon";
import "../globals.css";

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#f7f5ef" };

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

/** Cabecera, contenido y pie, en todas las páginas (cada página pone sus márgenes). */
export default function RootLayout({ children }: LayoutProps<"/">) {
  // suppressHydrationWarning: el navegador del iPhone (Chrome) añade a <html> un atributo suyo
  // (__gcrremoteframetoken) antes de que cargue la web; sin esto, React avisa de un error que no es
  // de la web. Solo afecta a los atributos de <html>, no a lo de dentro.
  return (
    <html lang="es" className={`site ${paragon.className}`} suppressHydrationWarning>
      <body>
        <Header />
        <main>{children}</main>
        <HideOnHome>
          <Footer />
        </HideOnHome>
        {/* Arranque (zoom de los campos en iPhone): public/boot.js. */}
        <script async src="/boot.js" />
        <CookieBanner />
        <ConsentScripts />
        <MobileLazyPhotos />
      </body>
    </html>
  );
}
