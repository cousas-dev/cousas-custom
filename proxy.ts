import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, validAdminCookie } from "@/lib/admin/session-token";
import { SITE_LOCK_COOKIE, siteLockToken } from "@/lib/site-lock";

const NOINDEX = "noindex, nofollow";

/**
 * 1) Panel de pedidos (/admin): sin sesión, directamente a la página de entrada, antes de pintar nada
 *    (si no, al entrar o recargar se veía medio segundo el panel vacío hasta que la página comprobaba
 *    la sesión). Las páginas y acciones del panel lo siguen comprobando también (requireAdmin).
 * 2) Web en privado: con SITE_PASSWORD (en el hosting), quien no ha puesto la contraseña va a /acceso
 *    (con la estética de la web; al acertar, una cookie de 30 días, app/api/acceso) y nada se indexa
 *    (cabecera «noindex» y robots.txt cerrado, app/robots.ts). Sin la variable, la web es pública.
 *    Quedan fuera: el panel y el Studio (tienen su propia entrada), la API (los avisos de Stripe y
 *    Sanity no saben la contraseña), /acceso y los archivos (el logo y la letra de los correos,
 *    robots.txt…).
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const password = process.env.SITE_PASSWORD;

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    const login = pathname === "/admin/login" || pathname.startsWith("/admin/login/");
    if (!login && !(await validAdminCookie(request.cookies.get(ADMIN_COOKIE)?.value))) {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }
    return NextResponse.next();
  }

  if (pathname === "/acceso") {
    // Sin web en privado, /acceso no tiene sentido: al inicio.
    if (!password) return NextResponse.redirect(new URL("/", request.url));
    const res = NextResponse.next();
    res.headers.set("X-Robots-Tag", NOINDEX);
    return res;
  }

  if (!password) return NextResponse.next();
  if (request.cookies.get(SITE_LOCK_COOKIE)?.value !== (await siteLockToken(password))) {
    const url = new URL("/acceso", request.url);
    if (pathname !== "/") url.searchParams.set("next", pathname + search);
    const res = NextResponse.redirect(url);
    res.headers.set("X-Robots-Tag", NOINDEX);
    return res;
  }
  const res = NextResponse.next();
  res.headers.set("X-Robots-Tag", NOINDEX);
  return res;
}

// Todas las páginas, salvo lo interno de Next.js, la API, el Studio y los archivos (con extensión).
export const config = { matcher: ["/((?!_next/|api/|studio|.*\\..*).*)"] };
