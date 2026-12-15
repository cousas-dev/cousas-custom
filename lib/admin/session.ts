import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";

/**
 * Acceso al panel de pedidos (/admin): una contraseña (ADMIN_PASSWORD) y, al entrar, una cookie
 * firmada (ADMIN_SESSION_SECRET) que dura 30 días. Solo en el servidor.
 * Cada página y cada acción del panel lo comprueba (requireAdmin): no basta con esconder enlaces.
 */
const COOKIE = "cousas_admin"; // = ADMIN_COOKIE de lib/admin/session-token.ts (proxy.ts)
const DAYS = 30;

function secret() {
  const s = process.env.ADMIN_SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("Falta ADMIN_SESSION_SECRET (al menos 32 caracteres, ver .env.example).");
  return s;
}

const sign = (value: string) => createHmac("sha256", secret()).update(value).digest("base64url");

function safeEqual(a: string, b: string) {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

/** ¿La contraseña es la del panel? (comparación de tiempo constante) */
export function checkPassword(password: string) {
  const real = process.env.ADMIN_PASSWORD;
  if (!real || real.length < 12) throw new Error("Falta ADMIN_PASSWORD (al menos 12 caracteres, ver .env.example).");
  return safeEqual(password, real);
}

/** Abre la sesión (en una acción del servidor, después de comprobar la contraseña). */
export async function startSession() {
  const expires = Date.now() + DAYS * 24 * 60 * 60 * 1000;
  const value = `${expires}.${sign(String(expires))}`;
  (await cookies()).set(COOKIE, value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(expires),
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

/** ¿Hay una sesión válida? (también la usa la web: con sesión del panel se ve la tienda en un drop) */
export async function isAdmin() {
  const value = (await cookies()).get(COOKIE)?.value ?? "";
  const [expires, signature] = value.split(".");
  if (!expires || !signature || !safeEqual(signature, sign(expires))) return false;
  // La caducidad se mira con la hora de cada visita: nunca en una página prerenderizada (Next.js
  // puede prerenderizar con las cookies al precargar enlaces; sin esto, Date.now() quedaría fijo).
  await connection();
  return Number(expires) > Date.now();
}

/** Sin sesión, a la página de entrada. */
export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}
