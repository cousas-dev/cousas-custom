import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Picture } from "@/components/Picture";
import { EncargosBanner } from "@/components/EncargosBanner";
import { getAbout } from "@/lib/content";
import { pageMetadata, plainText } from "@/lib/seo";

export async function generateMetadata() {
  const about = await getAbout().catch(() => null);
  return pageMetadata({
    title: about ? plainText(about.title, 70) : "Sobre mí",
    description: about ? plainText(about.html) : undefined,
    path: "/sobre-mi",
    seo: about?.seo,
  });
}

/**
 * «Sobre mí» (Studio → Páginas → Sobre mí). Escritorio: el título (columna 1) y el texto (2-4) a
 * media altura de la pantalla y la foto en la 6-9; debajo, el banner de encargos. Móvil: el texto y
 * debajo la foto.
 */
export default function SobreMiPage() {
  return (
    // Mientras llega del Studio (si no está en caché), un hueco del alto de la pantalla.
    <Suspense fallback={<div className="min-h-svh" />}>
      <SobreMiContent />
    </Suspense>
  );
}

async function SobreMiContent() {
  const about = await getAbout().catch(() => null);
  if (!about) notFound();

  return (
    <>
      <div className="page-grid page-top">
        <div className="col-span-6 mb-[30px] lg:col-span-1 lg:mb-0">
          <h1 className="center-sticky">{about.title}</h1>
        </div>
        <div className="col-span-6 lg:col-span-3 lg:col-start-2 lg:row-start-1">
          <div className="center-sticky max-lg:grid gap-[15px] min-[1800px]:w-[60%]" dangerouslySetInnerHTML={{ __html: about.html }} />
        </div>
        {about.photo && (
          <div className="photo-bg relative col-span-6 mt-[40px] aspect-[3/4] overflow-hidden lg:col-span-4 lg:col-start-6 lg:row-start-1 lg:mt-0">
            <Picture
              src={about.photo.url}
              srcSet={about.photo.srcset}
              sizes="(min-width: 1024px) 40vw, 100vw"
              alt={about.photo.alt}
              // Arriba del todo dentro de su hueco (sin recortar por arriba), centrada de lado.
              focal={[about.photo.focal?.[0] ?? 50, 0]}
              className="object-cover"
              priority
            />
          </div>
        )}
      </div>
      {/* En su propio <Suspense>, como en la tienda y la ficha: si su lectura del Studio no está en
          caché (p. ej. justo después de publicar un cambio), no bloquea el resto de la página. */}
      <Suspense fallback={null}>
        <EncargosBanner />
      </Suspense>
    </>
  );
}
