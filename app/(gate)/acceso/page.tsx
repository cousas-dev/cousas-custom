import { Suspense } from "react";
import { AccessForm } from "./AccessForm";

/**
 * Web en privado (SITE_PASSWORD, ver proxy.ts): el logo arriba, en el sitio de la cabecera, y en el
 * centro de la pantalla la contraseña, con los campos de la web (texto y una
 * línea fina debajo) y «→ Entrar». En el móvil, 5 de las 6 columnas (centrado).
 */
export default function AccessPage() {
  return (
    <div className="relative min-h-svh">
      <div className="flex h-[var(--header-h)] items-center justify-center">
        {/* eslint-disable-next-line @next/next/no-img-element -- SVG del logo */}
        <img src="/logo-cousas-negro.svg" alt="Cousas" width={80} height={30} className="block h-auto w-[80px]" />
      </div>
      <div className="absolute inset-0 flex items-center justify-center px-[var(--margin)]">
        <div className="grid w-full max-w-[calc(5*var(--col)+4*var(--gutter))] gap-[30px] lg:max-w-[var(--w2)]">
          <h1 className="sr-only">Acceso</h1>
          <Suspense fallback={null}>
            <AccessForm />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
