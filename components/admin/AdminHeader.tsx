import Link from "next/link";
import { logout } from "@/lib/admin/actions";
import { ui } from "./ui";

/** Barra superior del panel: el logo (lleva a la lista de pedidos) · «Studio» (productos y páginas, en otra pestaña), «Tienda» y «Salir». */
export function AdminHeader() {
  return (
    <header className="sticky top-0 z-10 border-b border-[#e5e5e5] bg-white/95 backdrop-blur">
      <div className={`${ui.page} flex h-14 items-center justify-between gap-6`}>
        <Link href="/admin/pedidos" aria-label="Pedidos" className="flex items-center">
          {/* eslint-disable-next-line @next/next/no-img-element -- SVG del logo */}
          <img src="/logo-cousas-negro.svg" alt="Cousas" width={56} height={21} className="block h-[21px] w-[56px]" />
        </Link>
        <nav className="flex items-center gap-1 text-[#404040]">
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
