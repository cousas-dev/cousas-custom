import { notFound } from "next/navigation";
import { getPage } from "@/lib/content";
import { pageMetadata, plainText } from "@/lib/seo";
import { EditorialPage } from "./EditorialPage";

/** Página de texto del Studio (Páginas) por su slug, con el diseño de la web. */
export async function PageContent({
  slug,
  variant,
}: {
  slug: string;
  variant?: "texto" | "about";
}) {
  const page = await getPage(slug);
  if (!page) notFound();
  return (
    <EditorialPage title={page.title} html={page.html} variant={variant} />
  );
}

/** Metadatos (título y descripción) de una página de texto del Studio. */
export async function pageContentMetadata(
  slug: string,
  path: string,
  fallbackTitle: string,
) {
  const page = await getPage(slug).catch(() => null);
  return pageMetadata({
    title: page ? plainText(page.title, 70) : fallbackTitle,
    description: page ? plainText(page.html) : undefined,
    path,
    seo: page?.seo,
  });
}
