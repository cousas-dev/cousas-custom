import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { getHome, getShipCountries, isDropClosing } from "@/lib/content";
import { CartDrawer } from "./CartDrawer";
import { MAIN_MENU } from "@/lib/navigation";
import { MainMenu } from "./MainMenu";

/** Si hay un drop anunciado, la tienda está cerrada: sin «Tienda» ni carrito. */
async function shopClosed() {
  await connection();
  const home = await getHome().catch(() => null);
  return !!home && isDropClosing(home.drop);
}

/** El carrito (se guarda en el navegador) y su panel. */
async function HeaderCart() {
  if (await shopClosed()) return null;
  const countries = await getShipCountries().catch(() => ["ES"]);
  return <CartDrawer countries={countries} />;
}

/** «Menu» con las páginas (sin «Tienda» si la tienda está cerrada por un drop). */
async function HeaderMenu() {
  const closed = await shopClosed();
  return (
    <MainMenu
      links={MAIN_MENU.filter((item) => !(closed && item.href === "/tienda"))}
    />
  );
}

/** El logo, con su enlace a la home: en el centro de la cabecera. */
function Logo() {
  return (
    <Link href="/" aria-label="Cousas – inicio" className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
      {/* eslint-disable-next-line @next/next/no-img-element -- SVG del logo, sin optimizar */}
      <img src="/logo-cousas-negro.svg" alt="Cousas" width={90} height={33} className="block h-auto w-[90px]" />
    </Link>
  );
}

/**
 * Cabecera, pegada arriba al bajar (sticky) y transparente: la navegación a la izquierda, el logo
 * en el centro y el carrito a la derecha. Escritorio: las páginas a la izquierda, una debajo de otra (5 px entre ellas), la primera a la
 * altura del logo y del carrito y las demás hacia abajo, y
 * «Carrito (n)» en la 10. Móvil: «Menu» y «(n)».
 */
export function Header() {
  return (
    // Una sola fila del alto de la cabecera (grid-rows): si la lista de páginas (escritorio) es más
    // alta y sale por abajo, la fila no crece y «Carrito (n)» sigue centrado con el logo.
    <header className="page-grid sticky top-0 z-30 h-[var(--header-h)] grid-rows-[var(--header-h)] items-center">
      <div className="col-span-3 flex items-center gap-[30px] lg:col-span-2 lg:flex-col lg:items-start lg:gap-[5px] lg:self-start lg:pt-[calc(var(--header-h)_/_2_-_0.5lh)]">
        <Suspense fallback={<MainMenu links={MAIN_MENU} />}>
          <HeaderMenu />
        </Suspense>
      </div>
      <Logo />
      <div className="col-span-3 justify-self-end lg:col-span-1 lg:col-start-10">
        <Suspense
          fallback={
            <span>
              <span className="max-lg:hidden">Carrito </span>(0)
            </span>
          }
        >
          <HeaderCart />
        </Suspense>
      </div>
    </header>
  );
}
