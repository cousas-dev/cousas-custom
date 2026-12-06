/**
 * Comprobación de la cookie del panel (cousas_admin) con Web Crypto, sin módulos de Node: la usa
 * proxy.ts, que en algunos hostings (Netlify) corre en el «edge». Mismo formato que
 * lib/admin/session.ts: «caducidad.firma», firma HMAC-SHA256 en base64url con ADMIN_SESSION_SECRET.
 */
export const ADMIN_COOKIE = "cousas_admin";

const base64url = (bytes: ArrayBuffer) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

/** ¿La cookie es una sesión válida y sin caducar? */
export async function validAdminCookie(value: string | undefined): Promise<boolean> {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!value || !secret) return false;
  const [expires, signature] = value.split(".");
  if (!expires || !signature || !(Number(expires) > Date.now())) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const expected = base64url(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(expires)));
  // Comparación sin cortar al primer carácter distinto.
  if (expected.length !== signature.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
  return diff === 0;
}
