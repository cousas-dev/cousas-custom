import { encodeSignatureHeader, SIGNATURE_HEADER_NAME } from "@sanity/webhook";
import { sanity } from "@/lib/sanity/client";

/**
 * Solo en local (instrumentation.ts): cuando se publica algo en el Studio, manda a
 * /api/revalidate el mismo aviso firmado que el webhook de Sanity en la web publicada.
 */
const TYPES = ["product", "category", "page", "homePage", "shopPage", "encargosPage", "aboutPage", "shipping"];
const g = globalThis as { __cousasStudioListener?: boolean };

export function listenToStudio() {
  const secret = process.env.SANITY_WEBHOOK_SECRET;
  if (!secret || g.__cousasStudioListener) return;
  g.__cousasStudioListener = true;

  let timer: ReturnType<typeof setTimeout> | undefined;
  const notify = (id: string) => {
    clearTimeout(timer);
    // Varios cambios seguidos (publicar toca varios documentos) → un solo aviso.
    timer = setTimeout(async () => {
      const body = JSON.stringify({ _id: id });
      const port = process.env.PORT || "3000";
      try {
        const signature = await encodeSignatureHeader(body, Date.now(), secret);
        await fetch(`http://localhost:${port}/api/revalidate`, {
          method: "POST",
          headers: { "Content-Type": "application/json", [SIGNATURE_HEADER_NAME]: signature },
          body,
        });
        console.log(`[studio] Cambio publicado (${id}): caché renovada.`);
      } catch (e) {
        console.error("[studio] No se ha podido renovar la caché:", e);
      }
    }, 800);
  };

  sanity
    .listen(`*[_type in $types && !(_id in path("drafts.**"))]`, { types: TYPES }, { includeResult: false, visibility: "query" })
    .subscribe({
      next: (e) => {
        if (e.type === "mutation") notify(e.documentId);
      },
      error: (e) => {
        g.__cousasStudioListener = false;
        console.error("[studio] Se ha cortado la escucha de cambios:", e);
      },
    });
}
