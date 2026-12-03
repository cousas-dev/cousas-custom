import { createHash } from "node:crypto";
import { revalidateTag } from "next/cache";
import { sanityWrite } from "@/lib/sanity/client";
import { stripe } from "@/lib/stripe";

/**
 * Reservas de 30 minutos (documentos «reservation» de Sanity) de un pago a medias. El dataset de
 * Sanity es público: en la reserva no se guarda el id del pago de Stripe (con él se podría
 * cancelar el pago de otra persona), sino una huella (SHA-256) que no permite recuperarlo.
 */
export const reservationKey = (sessionId: string) => createHash("sha256").update(sessionId).digest("hex");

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
