"use server";

import { updateTag } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { sendCustomerStatus, type NotifiableStatus } from "@/lib/emails/orders";
import { getOrderFromSession, updateOrderMeta, type OrderView } from "@/lib/shop/orders";
import { adjustStock } from "@/lib/shop/stock";
import { stripe } from "@/lib/stripe";
import { verifyTurnstile } from "@/lib/turnstile";
import { createPacklinkDraft } from "@/lib/packlink";
import { setFlash } from "./flash";
import { checkPassword, endSession, requireAdmin, startSession } from "./session";

/* ----------------------------------------------------------------------------------------------
   Entrar y salir
   ---------------------------------------------------------------------------------------------- */

// Intentos fallidos por dirección IP (en la memoria del servidor): 5 cada 15 minutos.
const failed = new Map<string, number[]>();
const WINDOW = 15 * 60 * 1000;

type LoginState = { error: string; attempt: number } | null;

export async function login(prev: LoginState, form: FormData): Promise<LoginState> {
  const attempt = (prev?.attempt ?? 0) + 1;
  const ip = ((await headers()).get("x-forwarded-for") ?? "").split(",")[0].trim() || "local";
  const now = Date.now();
  const recent = (failed.get(ip) ?? []).filter((t) => now - t < WINDOW);
  if (recent.length >= 5) return { error: "Demasiados intentos. Prueba otra vez dentro de 15 minutos.", attempt };
  if (!(await verifyTurnstile(form.get("cf-turnstile-response"), ip))) {
    return { error: "No hemos podido comprobar que no eres un robot. Vuelve a intentarlo.", attempt };
  }

  let valid: boolean;
  try {
    valid = checkPassword(String(form.get("password") ?? "").slice(0, 200));
  } catch (e) {
    console.error("[admin]", e);
    // El motivo exacto (falta la variable o es demasiado corta), para arreglarlo en el hosting.
    const why = e instanceof Error ? e.message : "";
    return {
      error: `El panel no está configurado: ${why || "revisa ADMIN_PASSWORD (12 caracteres o más) y ADMIN_SESSION_SECRET (32 o más)."}`,
      attempt,
    };
  }
  if (!valid) {
    failed.set(ip, [...recent, now]);
    await new Promise((r) => setTimeout(r, 800)); // frena los intentos automáticos
    return { error: "Contraseña incorrecta.", attempt };
  }
  failed.delete(ip);
  await startSession();
  redirect("/admin/pedidos");
}

export async function logout() {
  await endSession();
  redirect("/admin/login");
}

/* ----------------------------------------------------------------------------------------------
   Pedidos
   ---------------------------------------------------------------------------------------------- */

async function load(id: string): Promise<OrderView> {
  await requireAdmin();
  const order = await getOrderFromSession(id);
  if (!order) throw new Error("No se encuentra el pedido.");
  return order;
}

/** Cambia el estado, guarda lo que haga falta y avisa al cliente (una sola vez por estado). */
async function setStatus(order: OrderView, status: NotifiableStatus, extra: Record<string, string> = {}, notify = true) {
  const updated: OrderView = { ...order, status, tracking: { ...order.tracking, ...trackingFrom(extra) } };
  let notified = order.notified;
  if (notify && !notified.includes(status)) {
    if (await sendCustomerStatus(updated, status)) notified = [...notified, status];
  }
  await updateOrderMeta(order, { ...extra, order_status: status, notified: notified.join(",") });
}

function trackingFrom(extra: Record<string, string>) {
  const t: Partial<OrderView["tracking"]> = {};
  if ("tracking_carrier" in extra) t.carrier = extra.tracking_carrier;
  if ("tracking_number" in extra) t.number = extra.tracking_number;
  if ("tracking_url" in extra) t.url = extra.tracking_url;
  return t;
}

const field = (form: FormData, name: string, max = 300) => String(form.get(name) ?? "").trim().slice(0, max);
// Vuelta a la ficha con un aviso (en una cookie: no en la dirección, así no sale otra vez al recargar).
async function back(id: string, text: string, error = false): Promise<never> {
  await setFlash(text, error);
  redirect(`/admin/pedidos/${id}`);
}
const BAD_URL = "El enlace de seguimiento tiene que empezar por https://";

/** «Marcar como enviado»: guarda el seguimiento y manda «Tu pedido está en camino». */
export async function markShipped(id: string, form: FormData) {
  const order = await load(id);
  const url = field(form, "tracking_url", 450);
  if (url && !/^https?:\/\//i.test(url)) await back(id, BAD_URL, true);
  await setStatus(order, "shipped", {
    tracking_carrier: field(form, "tracking_carrier", 100),
    tracking_number: field(form, "tracking_number", 100),
    tracking_url: url,
  });
  await back(id, order.email ? `Marcado como enviado. A ${order.email} le ha llegado el aviso con el seguimiento.` : "Marcado como enviado.");
}

/** Guarda solo el seguimiento (sin cambiar el estado ni avisar). */
export async function saveTracking(id: string, form: FormData) {
  const order = await load(id);
  const url = field(form, "tracking_url", 450);
  if (url && !/^https?:\/\//i.test(url)) await back(id, BAD_URL, true);
  await updateOrderMeta(order, {
    tracking_carrier: field(form, "tracking_carrier", 100),
    tracking_number: field(form, "tracking_number", 100),
    tracking_url: url,
  });
  await back(id, "Seguimiento guardado.");
}

/**
 * Ya enviado: guarda el seguimiento corregido y vuelve a mandar «Tu pedido está en camino» con él
 * (p. ej. si el número estaba mal). El aviso normal solo sale una vez; este es a propósito.
 */
export async function resendShipped(id: string, form: FormData) {
  const order = await load(id);
  const url = field(form, "tracking_url", 450);
  if (url && !/^https?:\/\//i.test(url)) await back(id, BAD_URL, true);
  if (!order.email) await back(id, "Este pedido no tiene correo: no se puede avisar al cliente.", true);
  const extra = {
    tracking_carrier: field(form, "tracking_carrier", 100),
    tracking_number: field(form, "tracking_number", 100),
    tracking_url: url,
  };
  await updateOrderMeta(order, extra);
  const sent = await sendCustomerStatus({ ...order, tracking: { ...order.tracking, ...trackingFrom(extra) } }, "shipped");
  await back(
    id,
    sent ? `Seguimiento guardado y aviso enviado de nuevo a ${order.email}.` : "Seguimiento guardado, pero no se ha podido enviar el correo. Inténtalo otra vez en un momento.",
    !sent,
  );
}

/** Cancelar sin devolver el dinero (p. ej. un pedido que se reembolsará aparte). */
export async function cancelOrder(id: string, form: FormData) {
  const order = await load(id);
  if (form.get("restock") === "on" && order.status !== "cancelled" && order.status !== "refunded") {
    await adjustStock(order.itemKeys, 1);
    updateTag("catalog");
  }
  await setStatus(order, "cancelled", {}, form.get("notify") === "on");
  await back(id, "Pedido cancelado.");
}

/** Reembolsar todo en Stripe, marcar como reembolsado y avisar. */
export async function refundOrder(id: string, form: FormData) {
  const order = await load(id);
  if (!order.paymentIntentId) await back(id, "Este pedido no tiene un pago en Stripe que reembolsar.", true);
  const pending = Math.round((order.total - order.refunded) * 100);
  if (pending > 0) {
    await stripe().refunds.create(
      { payment_intent: order.paymentIntentId!, amount: pending, metadata: { order_number: order.number } },
      { idempotencyKey: `refund-${order.paymentIntentId}-${pending}` },
    );
  }
  if (form.get("restock") === "on" && order.status !== "cancelled" && order.status !== "refunded") {
    await adjustStock(order.itemKeys, 1);
    updateTag("catalog");
  }
  await setStatus(order, "refunded", {}, form.get("notify") === "on");
  await back(id, "Reembolso hecho en Stripe.");
}

/**
 * Eliminar del panel: el pedido deja de salir en /admin, pero el pago sigue en Stripe (los pagos
 * no se pueden borrar). No toca el stock ni avisa a nadie. Uno (desde la ficha) o varios (lista).
 */
export async function archiveOrders(form: FormData) {
  await requireAdmin();
  const ids = form.getAll("ids").map(String).filter((id) => /^cs_[A-Za-z0-9_]+$/.test(id));
  for (const id of ids) {
    const order = await getOrderFromSession(id);
    if (order?.paymentIntentId) await updateOrderMeta(order, { archived: "1" });
  }
  await setFlash(`${ids.length === 1 ? "Pedido eliminado" : `${ids.length} pedidos eliminados`} del panel. Siguen en Stripe.`);
  redirect("/admin/pedidos");
}

/** Crea el envío en Packlink PRO (si no se creó solo al pagar, o falló). */
export async function createPacklinkShipment(id: string) {
  const order = await load(id);
  if (order.packlinkRef) await back(id, "Este pedido ya tiene su envío en Packlink.");
  try {
    const ref = await createPacklinkDraft(order);
    await updateOrderMeta(order, { packlink_ref: ref, packlink_error: "" });
  } catch (e) {
    const msg = String(e instanceof Error ? e.message : e).slice(0, 450);
    await updateOrderMeta(order, { packlink_error: msg });
    await back(id, `No se ha podido crear el envío en Packlink: ${msg}`, true);
  }
  await back(id, "Envío creado en Packlink PRO. Complétalo allí: transportista, pago y etiqueta.");
}

/** Nota interna (solo la ve la tienda). */
export async function saveNote(id: string, form: FormData) {
  const order = await load(id);
  await updateOrderMeta(order, { note: field(form, "note", 480) });
  await back(id, "Nota guardada.");
}
