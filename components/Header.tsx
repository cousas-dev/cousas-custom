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

/** El logo, con su enlace a la home, en el centro (columnas del medio: 3-4 en móvil, 5-6 en escritorio). */
function Logo() {
  return (
    <Link href="/" aria-label="Cousas – inicio" className="col-span-2 col-start-3 row-start-1 justify-self-center lg:col-start-5">
      {/* eslint-disable-next-line @next/next/no-img-element -- SVG del logo, sin optimizar */}
      <img src="/logo-cousas-negro.svg" alt="Cousas" width={80} height={30} className="block h-auto w-[80px]" />
    </Link>
  );
}

/**
 * Cabecera, pegada arriba al bajar (sticky) y transparente: «Menu» a la izquierda, el logo en el
 * centro y «Carrito (n)» a la derecha. El menú se abre a pantalla completa (components/MainMenu.tsx).
 */
export function Header() {
  return (
    // Una sola fila del alto de la cabecera (grid-rows).
    <header className="page-grid sticky top-0 z-30 h-[var(--header-h)] grid-rows-[var(--header-h)] items-center text-[13px]">
      <div className="col-span-2 col-start-1 row-start-1 justify-self-start">
        <Suspense fallback={<MainMenu links={MAIN_MENU} />}>
          <HeaderMenu />
        </Suspense>
      </div>
      <Logo />
      {/* .header-cart: con el menú del móvil abierto no se ve (globals.css), sin mover nada. */}
      <span className="header-cart col-span-2 col-start-5 row-start-1 justify-self-end lg:col-start-9">
        <Suspense
          // Mientras carga, lo mismo que se verá después (el número llega al cargar el carrito).
          fallback={<span>Carrito<span className="ml-[5px]">(0)</span></span>}
        >
          <HeaderCart />
        </Suspense>
      </span>
    </header>
  );
}
