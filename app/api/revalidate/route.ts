import { isValidSignature, SIGNATURE_HEADER_NAME } from "@sanity/webhook";
import { revalidateTag } from "next/cache";
import { after } from "next/server";
import { getEncargos, getEncargosPage, getHome, getSiteSeo } from "@/lib/content";
import { getAllProductSlugs, getProductBySlug, getProducts } from "@/lib/shop/catalog";

/**
 * Aviso de Sanity (webhook) cada vez que Claudia publica, cambia o borra algo en el Studio: se
 * renueva la caché y el cambio se ve en la web enseguida.
 *
 * Alta en sanity.io/manage → el proyecto → API → Webhooks → «Create webhook»:
 *   - URL: https://<dominio>/api/revalidate
 *   - Dataset: production · Trigger on: Create, Update, Delete
 *   - Filter: _type in ["product", "page", "homePage", "shopPage", "encargosPage", "aboutPage", "shipping"]
 *   - HTTP method: POST · Secret: el mismo valor que SANITY_WEBHOOK_SECRET.
 */
export async function POST(request: Request) {
  const secret = process.env.SANITY_WEBHOOK_SECRET;
  if (!secret) return new Response("SANITY_WEBHOOK_SECRET no configurado", { status: 500 });

  const body = await request.text();
  const signature = request.headers.get(SIGNATURE_HEADER_NAME) ?? "";
  if (!(await isValidSignature(body, signature, secret))) {
    // Aviso en los registros del hosting: si pasa siempre, SANITY_WEBHOOK_SECRET no coincide con el
    // «Secret» del webhook en sanity.io/manage y los cambios del Studio tardan en verse.
    console.warn("[revalidate] Aviso de Sanity rechazado: la firma no coincide con SANITY_WEBHOOK_SECRET.");
    return new Response(null, { status: 401 });
  }

  // Lo guardado caduca al momento (con «max» la siguiente visita aún vería lo de antes, p. ej. una
  // pieza «vendida» a la que se le acaban de poner unidades). Justo después se piden aquí los datos
  // nuevos (warmUp), así las visitas no esperan.
  revalidateTag("catalog", { expire: 0 });
  revalidateTag("content", { expire: 0 });
  after(warmUp);
  return Response.json({ revalidated: true });
}

/** Vuelve a pedir a Sanity lo que usan las páginas, para dejar la caché al día. */
async function warmUp() {
  const slugs = await getAllProductSlugs().catch(() => [] as string[]);
  await Promise.allSettled([getProducts({ perPage: 48 }), getHome(), getEncargos(), getEncargosPage(), getSiteSeo()]);
  for (let i = 0; i < slugs.length; i += 4) {
    await Promise.allSettled(slugs.slice(i, i + 4).map((slug) => getProductBySlug(slug)));
  }
}
