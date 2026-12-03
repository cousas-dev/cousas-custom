import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { HomeGallery } from "@/components/HomeGallery";
import { HomeLock } from "@/components/HomeLock";
import { getHome, getSiteSeo } from "@/lib/content";
import { pageMetadata, SITE_DESCRIPTION, SITE_NAME } from "@/lib/seo";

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
 * Home: fotos con scroll infinito automático y el anuncio del próximo drop
 * (components/HomeGallery.tsx). Ocupa la pantalla entera, también por detrás de la cabecera.
 * Las fotos salen en un orden distinto (aleatorio) en cada visita: por eso la home se genera en
 * cada petición (connection), aunque las fotos y el drop siguen saliendo de la caché.
 */
export default function HomePage() {
  return (
    <>
      <h1 className="sr-only">Cousas – cerámica hecha a mano</h1>
      <HomeLock />
      {/* Dentro de <Suspense>: el orden aleatorio se decide en cada visita (connection), el resto
          de la página sale ya preparada. Mientras llegan las fotos se reserva la pantalla entera
          (del color del fondo): si no, el hueco quedaba vacío y el pie se veía medio segundo. */}
      <Suspense fallback={<div aria-hidden="true" className="h-[100lvh] bg-background" />}>
        <ShuffledGallery />
      </Suspense>
    </>
  );
}

async function ShuffledGallery() {
  await connection();
  const { images, drop } = await getHome().catch(() => ({
    images: [],
    drop: { active: false, name: "", date: null, description: "" },
  }));
  return <HomeGallery images={shuffle(images)} drop={drop} />;
}

/** Copia de la lista en orden aleatorio (Fisher-Yates). */
function shuffle<T>(list: T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
