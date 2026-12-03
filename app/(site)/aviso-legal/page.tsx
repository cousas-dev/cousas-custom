import { PageContent, pageContentMetadata } from "@/components/PageContent";

// Texto legal: se edita en Studio → Páginas → «Aviso Legal».
export function generateMetadata() {
  return pageContentMetadata("aviso-legal", "/aviso-legal", "Aviso Legal");
}

export default function Page() {
  return <PageContent slug="aviso-legal" />;
}
