import Link from "next/link";
import { logout } from "@/lib/admin/actions";
import { ui } from "./ui";

/** Barra superior del panel (65 px de alto y logo de 80 px, como la de la web): el logo (lleva a la lista de pedidos) · «Studio» (productos y páginas, en otra pestaña), «Tienda» y «Salir». */
export function AdminHeader() {
  return (
    // z-40: por encima de todo lo del panel (las casillas de la lista van en z-10 para poder
    // marcarlas por encima del enlace de su fila); los avisos de confirmación van más arriba.
    <header className="sticky top-0 z-40 border-b border-[#e5e5e5] bg-white">
      <div className={`${ui.page} flex h-[65px] items-center justify-between gap-6`}>
        <Link href="/admin/pedidos" aria-label="Pedidos" className="flex items-center">
          {/* eslint-disable-next-line @next/next/no-img-element -- SVG del logo */}
          <img src="/logo-cousas-negro.svg" alt="Cousas" width={80} height={30} className="block h-auto w-[80px]" />
        </Link>
        <nav className="flex items-center gap-1 text-[13px] text-[#404040]">
          {/* El Studio de Sanity: productos, páginas y ajustes de la web. */}
          <a href="/studio" target="_blank" rel="noopener noreferrer" className="rounded-md px-2 py-1 hover:bg-[#f7f7f7]">
            Studio ↗
          </a>
          <a href="/" target="_blank" rel="noopener noreferrer" className="rounded-md px-2 py-1 hover:bg-[#f7f7f7]">
            Tienda ↗
          </a>
          <form action={logout}>
            <button type="submit" className="rounded-md px-2 py-1 hover:bg-[#f7f7f7]">
              Salir
            </button>
          </form>
        </nav>
      </div>
    </header>
  );
}
