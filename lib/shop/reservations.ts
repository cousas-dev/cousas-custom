import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { revalidateTag } from "next/cache";
import { sanityWrite } from "@/lib/sanity/client";
import { stripe } from "@/lib/stripe";

/**
 * Reservas de 10 minutos (documentos «reservation» de Sanity) de un pago a medias. En la reserva no
 * se guarda el id del pago de Stripe a la vista (con él se podría cancelar el pago de otra
 * persona): va una huella (SHA-256) para encontrarla y el id cifrado (`session`), que solo la web
 * puede leer, para cerrar ese pago si otra persona se queda con la pieza (takeOverExpired).
 */
export const RESERVE_MINUTES = 10;
export const reservationKey = (sessionId: string) => createHash("sha256").update(sessionId).digest("hex");

// Cifrado del id del pago (AES-256-GCM) con una clave sacada de la clave secreta de Stripe.
const cipherKey = () => createHash("sha256").update(`cousas-reserva:${process.env.STRIPE_SECRET_KEY ?? ""}`).digest();
export function sealSession(id: string) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", cipherKey(), iv);
  const data = Buffer.concat([c.update(id, "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), data]).toString("base64url");
}
function openSession(sealed: string): string | null {
  try {
    const b = Buffer.from(sealed, "base64url");
    const d = createDecipheriv("aes-256-gcm", cipherKey(), b.subarray(0, 12));
    d.setAuthTag(b.subarray(12, 28));
    return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8");
  } catch {
    return null;
  }
}

/**
 * Stripe obliga a que un pago dure al menos 30 minutos, pero la reserva dura 10: pasado ese
 * tiempo la pieza vuelve a estar a la venta (aunque el pago siga abierto). Cuando otra persona va a
 * pagar esa pieza, se cierran antes en Stripe los pagos de las reservas caducadas que la tenían,
 * para que no se pueda cobrar dos veces la misma pieza. Si uno de esos pagos se acaba de completar
 * (no se deja cerrar), devuelve sus piezas: ya están vendidas.
 */
export async function takeOverExpired(
  wanted: { key: string; quantity: number; available: number }[],
): Promise<Set<string>> {
  const keys = wanted.map((w) => w.key);
  const parse = (k: string) => {
    const [productId, variantKey] = k.split("~");
    return { productId, variantKey: variantKey ?? null };
  };
  const ids = [...new Set(keys.map((k) => parse(k).productId))];
  const stale = await sanityWrite().fetch<{ productId: string; variantKey: string | null; quantity: number; session: string | null }[]>(
    `*[_type == "reservation" && product._ref in $ids && expiresAt <= now()]{ "productId": product._ref, variantKey, quantity, session }`,
    { ids },
    { cache: "no-store" },
  );
  const sold = new Set<string>();
  const sessions = new Map<string, string[]>(); // id del pago → piezas pedidas ahora que tenía
  const keyOf = (r: (typeof stale)[number]) =>
    keys.find((k) => {
      const p = parse(k);
      return p.productId === r.productId && p.variantKey === (r.variantKey ?? null);
    });
  // Solo hace falta quitársela a otro si sin esas unidades no llega (p. ej. pieza única).
  const staleQty = new Map<string, number>();
  for (const r of stale) {
    const k = keyOf(r);
    if (k) staleQty.set(k, (staleQty.get(k) ?? 0) + (r.quantity ?? 0));
  }
  const needed = new Set(wanted.filter((w) => w.available - (staleQty.get(w.key) ?? 0) < w.quantity).map((w) => w.key));
  for (const r of stale) {
    const key = keyOf(r);
    const id = key && needed.has(key) && r.session ? openSession(r.session) : null;
    if (key && id) sessions.set(id, [...(sessions.get(id) ?? []), key]);
  }
  for (const [id, pieces] of sessions) {
    const session = await stripe().checkout.sessions.retrieve(id).catch(() => null);
    if (session?.status === "open") {
      const closed = await stripe().checkout.sessions.expire(id).catch(() => null);
      if (!closed) {
        // Justo se estaba pagando: si se ha completado, la pieza es suya.
        const again = await stripe().checkout.sessions.retrieve(id).catch(() => null);
        if (again?.status !== "expired") {
          pieces.forEach((k) => sold.add(k));
          continue;
        }
      }
    } else if (session?.status === "complete") {
      pieces.forEach((k) => sold.add(k));
      continue;
    }
    await releaseReservations(id);
  }
  return sold;
}

/** Borra las reservas de un pago (pagado, cancelado o caducado): las piezas vuelven a la venta. */
export async function releaseReservations(sessionId: string) {
  await sanityWrite().delete({
    query: `*[_type == "reservation" && sessionKey == $key]`,
    params: { key: reservationKey(sessionId) },
  });
  // Al momento (no «max», que enseñaría una vez más la tienda de antes con las piezas apartadas).
  revalidateTag("catalog", { expire: 0 });
}

/**
 * El cliente se ha ido del pago sin pagar (vuelve atrás, en Stripe o con el navegador): se cierra
 * ese pago y las piezas vuelven a la venta enseguida. Si ya está pagado no se toca nada (el aviso
 * de Stripe resta el stock y borra la reserva).
 */
export async function cancelCheckout(sessionId: string) {
  const session = await stripe().checkout.sessions.retrieve(sessionId).catch(() => null);
  if (!session || session.status === "complete") return;
  if (session.status === "open") {
    // Si justo se acaba de pagar, Stripe no deja cerrarlo y la reserva sigue (la borra el aviso).
    const closed = await stripe().checkout.sessions.expire(sessionId).catch(() => null);
    if (!closed) return;
  }
  await releaseReservations(sessionId);
}
