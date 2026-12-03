import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { getHome, getShipCountries, isDropClosing } from "@/lib/content";
import { CartDrawer } from "./CartDrawer";
import { Footer } from "./Footer";
import { MainMenu } from "./MainMenu";
import { MAIN_MENU } from "@/lib/navigation";

/**
 * «Carrito» y su panel. El carrito se guarda en el navegador. Mientras hay un drop anunciado (la
 * tienda está cerrada) no se enseña: ni «Carrito» ni su panel.
 */
async function HeaderCart() {
  await connection();
  const home = await getHome().catch(() => null);
  if (home && isDropClosing(home.drop)) return null;
  const countries = await getShipCountries().catch(() => ["ES"]);
  return <CartDrawer countries={countries} />;
}

/** Si hay un drop anunciado (la tienda está cerrada): sin el enlace «Tienda». */
async function shopHidden() {
  await connection();
  const home = await getHome().catch(() => null);
  return !!home && isDropClosing(home.drop);
}

/** Móvil: el botón «Menu» con el menú a pantalla completa. */
async function HeaderMenu() {
  return <MainMenu hideShop={await shopHidden()} footer={<Footer inMenu />} />;
}

/** Escritorio: las páginas, en fila (sin menú). */
function NavLinks({ hideShop = false }: { hideShop?: boolean }) {
  return (
    <nav aria-label="Principal" className="flex items-center gap-[40px]">
      {MAIN_MENU.filter((item) => !(hideShop && item.href === "/tienda")).map((item) => (
        <Link key={item.href} href={item.href} className="link">
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
async function HeaderNav() {
  return <NavLinks hideShop={await shopHidden()} />;
}

/**
 * Cabecera fija (Figma), transparente. Todo en negro.
 * Móvil: icono de menú · logo (en el centro) · «(n)».
 * Escritorio: el logo, más grande, a la izquierda y, a la derecha, las páginas y «Carrito (n)», en
 * fila. Sin botón de menú.
 */
export function Header() {
  // Textos a 15 px. Escritorio: los enlaces y «Carrito» 1 px más abajo (con top, no con transform: un
  // transform rompería los paneles fijos que cuelgan de ellos).
  // La franja entera de la cabecera recoge los clics (no pasan a lo de debajo).
  return (
    <header className="fixed inset-x-0 top-[var(--header-top)] z-30 h-[var(--header-h)] pt-[var(--safe-top)] text-md">
      <div className="relative flex h-full items-center justify-between px-[var(--margin)]">
        <Link
          data-header-item
          data-header-logo
          href="/"
          aria-label="Cousas – inicio"
          className="pointer-events-auto pt-[6px] max-lg:absolute max-lg:left-1/2 max-lg:top-1/2 max-lg:-translate-x-1/2 max-lg:-translate-y-1/2"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- SVG del logo, sin optimizar */}
          <img
            src="/logo-cousas-negro.svg"
            alt="Cousas"
            width={70}
            height={26}
            className="block h-[27px] w-[73px] lg:h-[34px] lg:w-[92px]"
          />
        </Link>
        <div className="flex items-center gap-[40px] max-lg:contents">
          <div data-header-item className="pointer-events-auto max-lg:hidden lg:relative lg:top-px">
            <Suspense fallback={<NavLinks />}>
              <HeaderNav />
            </Suspense>
          </div>
          <div data-header-item className="pointer-events-auto lg:relative lg:top-px">
            <Suspense fallback={<span>(·)</span>}>
              <HeaderCart />
            </Suspense>
          </div>
          <div data-header-item data-header-menu className="pointer-events-auto order-first lg:hidden">
            <Suspense fallback={<MainMenu />}>
              <HeaderMenu />
            </Suspense>
          </div>
        </div>
      </div>
    </header>
  );
}
