import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, validAdminCookie } from "@/lib/admin/session-token";

const NOINDEX = "noindex, nofollow";

/** ¿La petición trae la contraseña de la web (acceso básico del navegador: usuario cualquiera)? */
function hasSitePassword(request: NextRequest, password: string) {
  const auth = request.headers.get("authorization") ?? "";
  if (!auth.startsWith("Basic ")) return false;
  try {
    const decoded = atob(auth.slice(6));
    const given = decoded.slice(decoded.indexOf(":") + 1);
    // Comparación sin atajos (mismo tiempo acierte o no).
    if (given.length !== password.length) return false;
    let diff = 0;
    for (let i = 0; i < given.length; i++) diff |= given.charCodeAt(i) ^ password.charCodeAt(i);
    return diff === 0;
  } catch {
    return false;
  }
}

/**
 * 1) Panel de pedidos (/admin): sin sesión, directamente a la página de entrada, antes de pintar nada
 *    (si no, al entrar o recargar se veía medio segundo el panel vacío hasta que la página comprobaba
 *    la sesión). Las páginas y acciones del panel lo siguen comprobando también (requireAdmin).
 * 2) Web en privado: con SITE_PASSWORD (en el hosting), el navegador pide una contraseña para ver la
 *    web (el usuario da igual) y nada se indexa (cabecera «noindex» y robots.txt cerrado, app/robots.ts).
 *    Sin la variable, la web es pública. Quedan fuera: el panel y el Studio (tienen su propia entrada),
 *    la API (los avisos de Stripe y Sanity no saben la contraseña) y los archivos (el logo y la letra
 *    de los correos, robots.txt…).
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const password = process.env.SITE_PASSWORD;

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    const login = pathname === "/admin/login" || pathname.startsWith("/admin/login/");
    if (!login && !(await validAdminCookie(request.cookies.get(ADMIN_COOKIE)?.value))) {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }
    return NextResponse.next();
  }

  if (!password) return NextResponse.next();
  if (!hasSitePassword(request, password)) {
    return new NextResponse("Web en preparación.", {
      status: 401,
      headers: { "WWW-Authenticate": 'Basic realm="Cousas", charset="UTF-8"', "X-Robots-Tag": NOINDEX },
    });
  }
  const res = NextResponse.next();
  res.headers.set("X-Robots-Tag", NOINDEX);
  return res;
}

// Todas las páginas, salvo lo interno de Next.js, la API, el Studio y los archivos (con extensión).
export const config = { matcher: ["/((?!_next/|api/|studio|.*\\..*).*)"] };
