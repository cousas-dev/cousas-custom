import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, validAdminCookie } from "@/lib/admin/session-token";

/**
 * Panel de pedidos: sin sesión, directamente a la página de entrada, antes de pintar nada (si no,
 * al entrar o recargar se veía medio segundo el panel vacío hasta que la página comprobaba la
 * sesión). Las páginas y acciones del panel lo siguen comprobando también (requireAdmin).
 */
export async function proxy(request: NextRequest) {
  if (await validAdminCookie(request.cookies.get(ADMIN_COOKIE)?.value)) return NextResponse.next();
  return NextResponse.redirect(new URL("/admin/login", request.url));
}

// Todo /admin salvo la entrada.
export const config = { matcher: ["/admin", "/admin/((?!login).*)"] };
