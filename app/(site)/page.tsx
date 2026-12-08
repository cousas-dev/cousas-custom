import type { Metadata } from "next";
import { Suspense } from "react";
import { HideScrollbar } from "@/components/HideScrollbar";
import { HomeContent } from "@/components/HomeView";
import { getHome, getSiteSeo } from "@/lib/content";
import { pageMetadata, SITE_DESCRIPTION, SITE_NAME, siteUrl } from "@/lib/seo";
import { SOCIAL_LINKS } from "@/lib/navigation";

// Como en Tatsmood: título solo «Cousas» e imagen para redes la primera foto de la home.
// El SEO elegido en Studio → Páginas → Home manda sobre la imagen automática.
export async function generateMetadata(): Promise<Metadata> {
  const [home, seo] = await Promise.all([
    getHome().catch(() => null),
    getSiteSeo().catch(() => null),
  ]);
  return {
    ...pageMetadata({
      description: SITE_DESCRIPTION,
      path: "/",
      image: home?.images[0],
      seo: seo?.home,
    }),
    title: { absolute: SITE_NAME },
  };
}

/**
 * Home: las fotos de Studio → Páginas → Home, sueltas y salteadas por la rejilla (de columna y media
 * en escritorio). Sin fotos en el Studio, las de los productos. Al pulsar en cualquier sitio, a la
 * tienda. Si hay un drop anunciado, su anuncio (mientras dura, la tienda está cerrada).
 */
export default function HomePage() {
  return (
    // Sin pie en la home (components/HideOnHome.tsx). Mientras llega, un hueco del alto de la pantalla.
    <>
      <SiteJsonLd />
      {/* En la home no se ve la barra de scroll (las fotos bajan solas). */}
      <HideScrollbar />
      <Suspense fallback={<div className="min-h-svh" />}>
        <HomeContent />
      </Suspense>
    </>
  );
}

/**
 * Datos estructurados de la tienda para Google (solo en la home): quién es (nombre, logo, redes)
 * y la web. Ayuda a que salga bien en los resultados (nombre del sitio, logo, perfiles).
 */
function SiteJsonLd() {
  const url = siteUrl();
  const data = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: SITE_NAME,
      url,
      logo: `${url}/icon.png`,
      description: SITE_DESCRIPTION,
      sameAs: SOCIAL_LINKS.map((l) => l.href),
    },
    { "@context": "https://schema.org", "@type": "WebSite", name: SITE_NAME, url, inLanguage: "es" },
  ];
  return (
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />
  );
}
