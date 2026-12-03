/** Clave pública de Cloudflare Turnstile (ver lib/turnstile.ts). En local, sin clave, la de prueba. */
export const turnstileSiteKey =
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || (process.env.NODE_ENV !== "production" ? "1x00000000000000000000AA" : "");
