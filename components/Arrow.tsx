import Link from "next/link";

/** Flecha fina y corta de la web («→ Encargos», «→ Checkout»…): una línea y su punta. */
export function Arrow() {
  return (
    <svg aria-hidden="true" viewBox="0 0 10 8" width="10" height="8" fill="none" stroke="currentColor" strokeWidth="0.75">
      <path d="M0 4h9.4M6 0.6 9.4 4 6 7.4" />
    </svg>
  );
}

/** Enlace con la flecha delante: «→ Tienda». */
export function ArrowLink({ href, children, className = "", onClick }: { href: string; children: React.ReactNode; className?: string; onClick?: () => void }) {
  return (
    <Link href={href} onClick={onClick} className={`inline-flex items-center gap-[6px] justify-self-start ${className}`}>
      <Arrow />
      {children}
    </Link>
  );
}
