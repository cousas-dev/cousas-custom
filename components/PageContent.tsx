import { notFound } from "next/navigation";
import { getPage } from "@/lib/content";
import { decodeEntities } from "@/lib/format";
import { pageMetadata, plainText } from "@/lib/seo";

/**
 * Página de texto del Studio (Páginas) por su slug: el título y debajo el texto. Escritorio: los dos
 * centrados en la página, de 4 columnas (la 4-7). Los títulos (el de la página y los de los
 * apartados), a 15 px, como en el móvil.
 */
export async function PageContent({ slug }: { slug: string }) {
  const page = await getPage(slug);
  if (!page) notFound();
  return (
    <div className="page-grid page-top">
      <h1 className="col-span-6 mb-[30px] lg:col-span-4 lg:col-start-4 lg:text-[15px]">{decodeEntities(page.title)}</h1>
      <div className="col-span-6 grid content-start gap-[15px] lg:col-span-4 lg:col-start-4 lg:[&_:is(h2,h3)]:text-[15px]" dangerouslySetInnerHTML={{ __html: page.html }} />
    </div>
  );
}

/** Metadatos (título y descripción) de una página de texto del Studio. */
export async function pageContentMetadata(slug: string, path: string, fallbackTitle: string) {
  const page = await getPage(slug).catch(() => null);
  return pageMetadata({
    title: page ? plainText(page.title, 70) : fallbackTitle,
    description: page ? plainText(page.html) : undefined,
    path,
    seo: page?.seo,
  });
}
