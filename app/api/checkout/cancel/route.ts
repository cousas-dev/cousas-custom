import { NextResponse, type NextRequest } from "next/server";
import { cancelCheckout } from "@/lib/shop/reservations";

/**
 * El cliente se va del pago de Stripe sin pagar: se cierra ese pago y se liberan enseguida las
 * piezas apartadas (si no, quedarían reservadas hasta 10 min).
 * - GET: «Atrás» dentro de Stripe. Vuelve a la tienda.
 * - POST: «Atrás» del navegador (el carrito lateral lo avisa al volver a la web).
 */
const valid = (id: unknown): id is string => typeof id === "string" && /^cs_[A-Za-z0-9_]{10,200}$/.test(id);

export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("session_id");
  if (valid(id)) await cancelCheckout(id).catch((e) => console.error("[pago] No se ha podido liberar la reserva:", e));
  // A la tienda, con el carrito como estaba (se guarda en el navegador).
  return NextResponse.redirect(new URL("/tienda", request.url));
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { session?: unknown };
  if (valid(body.session)) await cancelCheckout(body.session).catch((e) => console.error("[pago] No se ha podido liberar la reserva:", e));
  return new Response(null, { status: 204 });
}
