import { notFound } from "next/navigation";
import { getPage } from "@/lib/content";
import { decodeEntities } from "@/lib/format";
import { pageMetadata, plainText } from "@/lib/seo";

/**
 * Página de texto del Studio (Páginas) por su slug: el título y debajo el texto. Escritorio: los dos
 * centrados en la página, de 4 columnas (la 4-7), a 130 px del borde de arriba (la cabecera y otro
 * tanto de aire).
 */
export async function PageContent({ slug }: { slug: string }) {
  const page = await getPage(slug);
  if (!page) notFound();
  return (
    <div className="page-grid page-top lg:pt-[var(--header-h)]">
      <h1 className="col-span-6 mb-[30px] lg:col-span-4 lg:col-start-4">{decodeEntities(page.title)}</h1>
      <div className="col-span-6 grid content-start gap-[15px] lg:col-span-4 lg:col-start-4" dangerouslySetInnerHTML={{ __html: page.html }} />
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
