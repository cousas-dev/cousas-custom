import { PageContent, pageContentMetadata } from "@/components/PageContent";

// Texto legal: se edita en Studio → Páginas → «Política de Cookies».
export function generateMetadata() {
  return pageContentMetadata("politica-de-cookies", "/politica-de-cookies", "Política de Cookies");
}

export default function Page() {
  return <PageContent slug="politica-de-cookies" />;
}
