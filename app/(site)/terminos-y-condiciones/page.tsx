import { PageContent, pageContentMetadata } from "@/components/PageContent";

// Texto legal: se edita en Studio → Páginas → «Términos y condiciones».
export function generateMetadata() {
  return pageContentMetadata("terminos-y-condiciones", "/terminos-y-condiciones", "Términos y condiciones");
}

export default function Page() {
  return <PageContent slug="terminos-y-condiciones" />;
}
