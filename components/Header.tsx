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

/** El logo, con su enlace a la home, a la izquierda. */
function Logo() {
  return (
    <Link href="/" aria-label="Cousas – inicio" className="col-span-3 col-start-4 row-start-1 justify-self-end lg:col-span-1 lg:col-start-10">
      {/* eslint-disable-next-line @next/next/no-img-element -- SVG del logo, sin optimizar */}
      <img src="/logo-cousas-negro.svg" alt="Cousas" width={70} height={26} className="block h-auto w-[70px]" />
    </Link>
  );
}

/**
 * Cabecera, pegada arriba al bajar (sticky) y transparente: el logo a la izquierda y, a la derecha,
 * «Carrito (n)» y «Menu». Escritorio: al pasar el ratón por «Menu», las páginas una debajo de otra,
 * la primera en su sitio. Móvil: el menú a pantalla completa.
 */
export function Header() {
  return (
    // Una sola fila del alto de la cabecera (grid-rows): si la lista de páginas (escritorio) es más
    // alta y sale por abajo, la fila no crece y todo sigue centrado con el logo.
    <header className="page-grid sticky top-0 z-30 h-[var(--header-h)] grid-rows-[var(--header-h)] items-center">
      <Logo />
      {/* PRUEBA: navegación a la izquierda («Menu» y luego «Carrito») y el logo a la derecha. */}
      <div className="col-span-3 col-start-1 row-start-1 flex flex-row-reverse items-center justify-end gap-[12px] lg:col-span-3 lg:col-start-1 lg:gap-[50px]">
        {/* .header-cart: con el menú del móvil abierto no se ve (globals.css), sin mover nada. */}
        <span className="header-cart">
          <Suspense
            // Mientras carga, lo mismo que se verá después (el número llega al cargar el carrito).
            fallback={<span>Carrito<span className="ml-[5px]">(0)</span></span>}
          >
            <HeaderCart />
          </Suspense>
        </span>
        <Suspense fallback={<MainMenu links={MAIN_MENU} />}>
          <HeaderMenu />
        </Suspense>
      </div>
    </header>
  );
}
