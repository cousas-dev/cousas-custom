/**
 * Web en privado (SITE_PASSWORD, ver proxy.ts): la cookie que deja pasar a quien ha puesto la
 * contraseña en /acceso. Guarda un resumen (SHA-256) de la contraseña, no la contraseña: si se cambia
 * SITE_PASSWORD, las cookies antiguas dejan de valer.
 */
export const SITE_LOCK_COOKIE = "cousas_acceso";

export async function siteLockToken(password: string): Promise<string> {
  const data = new TextEncoder().encode(`cousas-acceso:${password}`);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Dirección de vuelta segura tras entrar: solo rutas de la propia web («/tienda»…), nunca otra web. */
export function safeNext(next: unknown): string {
  const n = typeof next === "string" ? next : "";
  return n.startsWith("/") && !n.startsWith("//") && !n.startsWith("/acceso") ? n : "/";
}
