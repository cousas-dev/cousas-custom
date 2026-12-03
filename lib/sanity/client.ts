import { createClient } from "next-sanity";
import { apiVersion, dataset, projectId } from "@/sanity/env";

/**
 * Lecturas de Sanity para la web (solo lo publicado), solo en el servidor. El dataset es privado
 * (en él están los pedidos, con nombres y direcciones), así que se lee con el token de
 * SANITY_READ_TOKEN (sanity.io/manage → API → Tokens, permiso «Viewer»). Las fotos se sirven
 * igual desde el CDN de Sanity. Sin la caché de Sanity (useCdn: false): la web ya guarda cada
 * lectura con «use cache» (lib/shop/catalog.ts, lib/content.ts) y Sanity avisa al publicar
 * (app/api/revalidate), así siempre se lee lo último.
 */
export const sanity = createClient({
  projectId,
  dataset,
  apiVersion,
  useCdn: false,
  perspective: "published",
  token: process.env.SANITY_READ_TOKEN,
});

/**
 * Escrituras (pedidos, reservas y stock): solo en el servidor, con el token de SANITY_WRITE_TOKEN
 * (sanity.io/manage → API → Tokens, permiso «Editor»). Nunca llega al navegador.
 */
export function sanityWrite() {
  const token = process.env.SANITY_WRITE_TOKEN;
  if (!token) throw new Error("Falta SANITY_WRITE_TOKEN (ver .env.example).");
  return createClient({ projectId, dataset, apiVersion, useCdn: false, token, perspective: "raw" });
}
