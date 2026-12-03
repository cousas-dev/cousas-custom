import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/seo";
import { getAllProductSlugs } from "@/lib/shop/catalog";

// sitemap.xml automático: home, tienda, páginas y productos publicados en el Studio.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const products = await getAllProductSlugs().catch(() => []);
  const url = (path: string, priority: number) => ({
    url: `${base}${path}`,
    priority,
  });
  return [
    url("/", 1),
    url("/tienda", 0.9),
    url("/encargos", 0.6),
    url("/sobre-mi", 0.6),
    url("/aviso-legal", 0.2),
    url("/politica-de-cookies", 0.2),
    url("/terminos-y-condiciones", 0.2),
    ...products.map((slug) => url(`/producto/${slug}`, 0.8)),
  ];
}
