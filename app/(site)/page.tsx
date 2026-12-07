import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { DropBanner } from "@/components/DropBanner";
import { HomeGallery, type HomeGalleryItem } from "@/components/HomeGallery";
import { AutoScroll } from "@/components/AutoScroll";
import { InfiniteGallery } from "@/components/InfiniteGallery";
import { HideScrollbar } from "@/components/HideScrollbar";
import { getHome, getSiteSeo, isDropClosing, type Photo } from "@/lib/content";
import { getProducts } from "@/lib/shop/catalog";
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

/**
 * Si el drop está anunciado depende de la hora de ahora: se decide en cada visita (connection()),
 * no al generar la página.
 */
async function HomeContent() {
  await connection();
  const home = await getHome().catch(() => null);
  const drop = home?.drop ?? { active: false, name: "", date: null, description: "" };
  const closed = isDropClosing(drop);
  return (
    <div className="page-top">
      <h1 className="sr-only">Cousas</h1>
      {closed && drop.date ? (
        // Drop anunciado (tienda cerrada): las fotos siguen pasando detrás, sin enlace, y encima,
        // a pantalla completa, una sola capa transparente con el anuncio en el centro. Al pasar el
        // ratón por el anuncio, esa capa desenfoca lo que hay detrás (15 px; un único desenfoque de
        // la capa, no uno por foto). Por debajo de la cabecera (z-30).
        <>
          <div aria-hidden="true" inert>
            <Gallery items={shuffle(await galleryItems(home?.images ?? []))} />
          </div>
          <section
            aria-label="Próximo drop"
            className="fixed inset-0 z-20 grid place-items-center px-[var(--margin)] text-center backdrop-blur-none transition-[backdrop-filter] duration-300 has-[button:hover]:backdrop-blur-[15px]"
          >
            <DropBanner name={drop.name} date={drop.date} description={drop.description} />
          </section>
        </>
      ) : (
        // Fotos también hacia arriba y bajando sola (ver Gallery, más abajo). Un clic en cualquier
        // sitio (salvo la cabecera) lleva a la tienda: toda la galería es un enlace.
        <Link href="/tienda" aria-label="Ir a la tienda" className="block">
          <Gallery items={shuffle(await galleryItems(home?.images ?? []))} />
        </Link>
      )}
    </div>
  );
}

/**
 * La galería con dos copias encima y dos debajo (components/InfiniteGallery.tsx: al entrar se coloca
 * en la de verdad y, al alejarse, salta una copia: infinita hacia arriba y hacia abajo) y bajando
 * sola (components/AutoScroll.tsx).
 */
function Gallery({ items: list }: { items: HomeGalleryItem[] }) {
  if (!list.length) return null;
  // En escritorio van de dos en dos, con dos tipos de fila que se alternan. Para que al pasar de una
  // copia a la siguiente no quede una foto sola en su fila ni se repita el mismo tipo de fila, el
  // número de fotos tiene que ser múltiplo de 4: si no lo es, se completa repitiendo las primeras.
  const items = [...list];
  for (let i = 0; items.length % 4 !== 0; i++) items.push({ ...list[i % list.length], key: `${list[i % list.length].key}-r${i}` });
  return (
    <AutoScroll>
      <InfiniteGallery>
        <HomeGallery items={items} copy />
        <HomeGallery items={items} copy />
        <HomeGallery items={items} />
        <HomeGallery items={items} copy />
        <HomeGallery items={items} copy />
      </InfiniteGallery>
    </AutoScroll>
  );
}

/**
 * En orden aleatorio, distinto en cada visita (la home se genera en cada visita: connection()).
 */
function shuffle<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Las fotos de la home o, si no hay, la foto principal de cada producto. */
async function galleryItems(images: Photo[]): Promise<HomeGalleryItem[]> {
  if (images.length) {
    return images.map((img, i) => ({ key: `${img.id}-${i}`, src: img.url, srcset: img.srcset, focal: img.focal, alt: img.alt || "Cousas", landscape: img.width > img.height }));
  }
  const products = await getProducts({ perPage: 48 }).catch(() => []);
  return products
    .filter((p) => p.images[0])
    .map((p) => {
      const img = p.images[0];
      return { key: p.id, src: img.src, srcset: img.srcset, focal: img.focal, alt: p.name, landscape: !!(img.width && img.height && img.width > img.height) };
    });
}
