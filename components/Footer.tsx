import Link from "next/link";
import { cacheLife } from "next/cache";
import { LEGAL_LINKS, SOCIAL_LINKS, type NavLink } from "@/lib/navigation";

function Links({ links }: { links: NavLink[] }) {
  return (
    <ul className="grid">
      {links.map((l) => (
        <li key={l.href}>
          {l.external ? (
            <a
              href={l.href}
              target="_blank"
              rel="noopener noreferrer"
              className="link"
            >
              {l.label}
            </a>
          ) : (
            <Link href={l.href} className="link">
              {l.label}
            </Link>
          )}
        </li>
      ))}
    </ul>
  );
}

/** Año actual para el «©» (en caché: Next.js no permite leer la fecha al prerenderizar). */
async function Year() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

/**
 * Pie (Figma): redes · páginas legales · © y firma. En móvil, redes y legales en dos columnas.
 * Va en cada página, debajo del contenido (directamente o con WithFooter). La home no tiene pie.
 */
export function Footer({ inMenu = false }: { inMenu?: boolean }) {
  return (
    <footer
      className={`page-grid gap-y-[60px] pb-[calc(var(--margin)+var(--safe-bottom))] text-xs leading-[1.5] ${inMenu ? "" : "pt-[200px] lg:pt-[var(--margin)]"}`}
    >
      {/* Móvil (6 col.): redes (1-3), legales (4-6) y firma debajo. Escritorio (10 col.): redes en la
          1, legales en la 4 y la firma en la 9, abajo, a la altura de la última línea. (En el menú,
          igual, sin el espacio de arriba.) */}
      <div className="max-lg:contents lg:col-span-6 lg:col-start-1 lg:grid lg:grid-cols-subgrid">
        <div className="col-span-3 lg:col-span-3">
          <Links links={SOCIAL_LINKS} />
        </div>
        {/* En el menú del móvil, sin los legales. */}
        <div className={`col-span-3 lg:col-span-3 ${inMenu ? "max-lg:hidden" : ""}`}>
          <Links links={LEGAL_LINKS} />
        </div>
      </div>
      {/* Con la misma separación entre líneas que las listas de enlaces (escritorio: sin separación,
          como los enlaces del menú). */}
      <p className="col-span-3 col-start-4 grid content-start lg:col-span-2 lg:col-start-9 lg:self-end">
        <span>
          © <Year /> Cousas
        </span>
        <a
          href="https://www.instagram.com/donthillhere/"
          target="_blank"
          rel="noopener noreferrer"
          className="link justify-self-start text-soft"
        >
          Site by Elvis Fabricio
        </a>
      </p>
    </footer>
  );
}
