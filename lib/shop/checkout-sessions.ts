import { getSellable } from "@/lib/shop/availability";
import { stripe } from "@/lib/stripe";

/**
 * Pagos de Stripe a medias. Como en Shopify, empezar a pagar no aparta las piezas: siguen a la
 * venta hasta que alguien termina de pagar. Para no cobrar dos veces la misma pieza, en cuanto se
 * vende (app/api/stripe/webhook) se cierran en Stripe los demás pagos abiertos que la llevaban y
 * ya no llegan (closeOutsold): quien estuviera en esa página de pago ya no puede pagar.
 */

/** «clave:unidades,clave:unidades» (metadatos del pago) → [clave, unidades]. */
function itemsOf(items: string): [string, number][] {
  return items
    .split(",")
    .filter(Boolean)
    .map((part) => {
      const [key, qty] = part.split(":");
      return [key, Math.max(1, Number(qty) || 1)];
    });
}

/**
 * El cliente se ha ido del pago sin pagar (vuelve atrás, o empieza otro pago desde el mismo
 * navegador): se cierra en Stripe. Si ya está pagado o caducado, no se toca.
 */
export async function cancelCheckout(sessionId: string) {
  const session = await stripe().checkout.sessions.retrieve(sessionId).catch(() => null);
  if (session?.status === "open") await stripe().checkout.sessions.expire(sessionId).catch(() => null);
}

/**
 * Después de una venta: cierra los otros pagos abiertos que llevan alguna de esas piezas en más
 * unidades de las que quedan (p. ej. una pieza única que ya se ha vendido).
 */
export async function closeOutsold(soldSessionId: string, soldItems: string) {
  const keys = itemsOf(soldItems).map(([k]) => k);
  if (!keys.length) return;
  const left = await getSellable(keys);
  for await (const s of stripe().checkout.sessions.list({ status: "open", limit: 100 })) {
    if (s.id === soldSessionId || !s.metadata?.order_number) continue;
    const short = itemsOf(s.metadata.items ?? "").some(([k, qty]) => keys.includes(k) && (left.get(k)?.available ?? 0) < qty);
    if (short) await stripe().checkout.sessions.expire(s.id).catch(() => null); // si justo se paga, no deja
  }
}
