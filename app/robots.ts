import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/seo";

// robots.txt: todo indexable salvo las páginas de pedido y la API. (El panel y el Studio no se
// nombran aquí, para no anunciarlos: llevan la cabecera «noindex», ver next.config.ts.)
export default function robots(): MetadataRoute.Robots {
  // Web en privado (SITE_PASSWORD, ver proxy.ts): nada indexable.
  if (process.env.SITE_PASSWORD) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: ["/pedido/", "/api/"] },
      // Robots que copian webs para entrenar IA: no aportan visitas y gastan tráfico del hosting.
      // (Los buscadores, también los de IA que enlazan a la web, siguen entrando.)
      {
        userAgent: ["GPTBot", "CCBot", "ClaudeBot", "anthropic-ai", "Google-Extended", "Applebot-Extended", "Bytespider", "Meta-ExternalAgent", "Diffbot", "Omgilibot"],
        disallow: "/",
      },
    ],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
