import { clientIp, createRateLimit } from "@/lib/rate-limit";
import { safeNext, SITE_LOCK_COOKIE, siteLockToken } from "@/lib/site-lock";

const allow = createRateLimit(10, 10 * 60 * 1000);

/**
 * Formulario de /acceso (web en privado, ver proxy.ts). Con la contraseña buena, deja la cookie de
 * acceso (30 días) y vuelve a la página que se quería ver; si no, vuelve a /acceso con el aviso.
 * Funciona sin JavaScript (un formulario normal).
 */
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const next = safeNext(form?.get("next"));
  const back = (error: string) =>
    Response.redirect(new URL(`/acceso?error=${error}&next=${encodeURIComponent(next)}`, request.url), 303);

  const password = process.env.SITE_PASSWORD;
  if (!password) return Response.redirect(new URL(next, request.url), 303);
  if (!allow(clientIp(request))) return back("espera");
  if (String(form?.get("password") ?? "") !== password) return back("1");

  const res = new Response(null, { status: 303, headers: { Location: new URL(next, request.url).toString() } });
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  res.headers.append(
    "Set-Cookie",
    `${SITE_LOCK_COOKIE}=${await siteLockToken(password)}; Path=/; Max-Age=${30 * 24 * 60 * 60}; HttpOnly; SameSite=Lax${secure}`,
  );
  return res;
}
