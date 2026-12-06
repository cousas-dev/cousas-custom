import { notFound } from "next/navigation";
import { getPage } from "@/lib/content";
import { decodeEntities } from "@/lib/format";
import { pageMetadata, plainText } from "@/lib/seo";

/**
 * Página de texto del Studio (Páginas) por su slug. Escritorio: el título en la columna 1, a media
 * altura y quieto al bajar, y el texto en la 2-5. Móvil: el título y debajo el texto.
 */
export async function PageContent({ slug }: { slug: string }) {
  const page = await getPage(slug);
  if (!page) notFound();
  return (
    <div className="page-grid page-top">
      <div className="col-span-6 mb-[40px] lg:col-span-1 lg:mb-0">
        <h1 className="center-sticky max-lg:text-[14px]">{decodeEntities(page.title)}</h1>
      </div>
      <div className="col-span-6 grid content-start gap-[15px] lg:col-span-4 lg:col-start-2 lg:row-start-1" dangerouslySetInnerHTML={{ __html: page.html }} />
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
