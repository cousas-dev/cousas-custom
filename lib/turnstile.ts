/**
 * Cloudflare Turnstile: comprobación «no soy un robot» sin captchas que molesten (casi siempre
 * invisible; solo si algo parece raro pide un clic). Gratis y sin cookies de seguimiento.
 * Claves en dash.cloudflare.com → Turnstile: NEXT_PUBLIC_TURNSTILE_SITE_KEY (la del navegador) y
 * TURNSTILE_SECRET_KEY (solo el servidor). En local, sin claves, se usan las de prueba de
 * Cloudflare (siempre pasan).
 */
const DEV = process.env.NODE_ENV !== "production";
const TEST_SECRET = "1x0000000000000000000000000000000AA";

/** ¿La respuesta del navegador (campo «cf-turnstile-response») es de una persona? */
export async function verifyTurnstile(token: FormDataEntryValue | null, ip?: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY || (DEV ? TEST_SECRET : "");
  if (!secret) {
    console.warn("[turnstile] Sin TURNSTILE_SECRET_KEY: el formulario no comprueba robots.");
    return true;
  }
  if (typeof token !== "string" || !token || token.length > 2048) return false;
  const body = new URLSearchParams({ secret, response: token });
  if (ip && ip !== "local") body.set("remoteip", ip);
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
      signal: AbortSignal.timeout(10_000),
    });
    const data = (await res.json()) as { success?: boolean; "error-codes"?: string[]; hostname?: string };
    if (!data.success) console.warn("[turnstile] No superado:", data["error-codes"]?.join(", ") || "sin motivo", data.hostname ?? "");
    return data.success === true;
  } catch (e) {
    console.error("[turnstile] No se ha podido comprobar:", e);
    return false;
  }
}
