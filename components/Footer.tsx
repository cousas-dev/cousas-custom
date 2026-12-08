import Link from "next/link";
import { cacheLife } from "next/cache";
import { LEGAL_LINKS, SOCIAL_LINKS, type NavLink } from "@/lib/navigation";

function Links({ links }: { links: NavLink[] }) {
  return (
    <ul>
      {links.map((l) => (
        <li key={l.href}>
          {l.external ? (
            <a href={l.href} target="_blank" rel="noopener noreferrer">
              {l.label}
            </a>
          ) : (
            <Link href={l.href}>{l.label}</Link>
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
 * Pie. Escritorio, en una fila abajo: redes (columna 1), legales (2) y el © y la firma (9-10).
 * Móvil: uno debajo de otro, redes, legales y ©.
 */
export function Footer() {
  return (
    <footer className="page-grid block-gap gap-y-[40px] pb-[var(--margin)] lg:items-end">
      <nav aria-label="Redes sociales" className="col-span-6 lg:col-span-1 lg:col-start-1 lg:row-start-1">
        <Links links={SOCIAL_LINKS} />
      </nav>
      <nav aria-label="Información legal" className="col-span-6 lg:col-span-2 lg:col-start-2 lg:row-start-1">
        <Links links={LEGAL_LINKS} />
      </nav>
      <p className="col-span-6 whitespace-nowrap lg:col-span-2 lg:col-start-9 lg:row-start-1 lg:text-right">
        © <Year /> Cousas
        <br />
        <a href="https://www.instagram.com/donthillhere/" target="_blank" rel="noopener noreferrer" className="text-black/40">
          Site by Elvis Fabricio
        </a>
      </p>
    </footer>
  );
}
