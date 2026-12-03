import { notFound } from "next/navigation";
import { Picture } from "@/components/Picture";
import { WithFooter } from "@/components/WithFooter";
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

/** «Sobre mí» (Studio → Páginas → Sobre mí): el título, el texto y la foto de Claudia. */
export default async function SobreMiPage() {
  const about = await getAbout().catch(() => null);
  if (!about) notFound();

  return (
    <WithFooter>
      {/* Figma «sobre mí». Escritorio (10 columnas): una sola pantalla, con el pie abajo: el título
          en la columna 1, el texto en las 2-4 y la foto en las 7-9, en 3 / 4, centrados en vertical
          en el espacio que deja el pie. Móvil (6 columnas): el título, la foto y el texto, uno
          debajo de otro, a todo el ancho; después, el pie. */}
      <div className="page-grid flex-1 items-start pt-[var(--content-top)] lg:content-center lg:items-center lg:pb-[var(--margin)] lg:pt-[var(--ficha-arriba)]">
        <h1 className="page-title col-span-6 mb-[25px] lg:col-span-1 lg:col-start-1 lg:row-start-1 lg:mb-0">{about.title}</h1>
        {/* En escritorio, un 5 % más estrecho por la derecha (15 % en pantallas grandes). */}
        <div
          className="wp-content col-span-6 row-start-3 mt-[15px] lg:col-span-3 lg:col-start-2 lg:row-start-1 lg:mt-0 lg:pr-[5%] 2xl:pr-[15%]"
          dangerouslySetInnerHTML={{ __html: about.html }}
        />
        {about.photo && (
          <div className="relative col-span-6 col-start-1 row-start-2 aspect-[3/4] overflow-hidden bg-background-dark lg:col-span-3 lg:col-start-7 lg:row-start-1">
            <Picture
              src={about.photo.url}
              srcSet={about.photo.srcset}
              sizes="(min-width: 1024px) 30vw, 100vw"
              alt={about.photo.alt}
              focal={about.photo.focal}
              className="object-cover"
            />
          </div>
        )}
      </div>
    </WithFooter>
  );
}
