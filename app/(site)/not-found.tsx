import Link from "next/link";
import { WithFooter } from "@/components/WithFooter";

/** Página no encontrada: con la misma rejilla y tamaños que las páginas de texto. */
export default function NotFound() {
  return (
    <WithFooter>
    <div className="page-grid items-start pb-[var(--page-bottom)] pt-[var(--content-top)]">
      <h1 className="page-title col-span-2 text-lg lg:col-span-2">No encontrada</h1>
      <div className="col-span-4 col-start-3 lg:col-span-5 lg:col-start-3">
        <p>Esta página no existe o ya no está disponible.</p>
        <Link href="/tienda" className="link mt-[1.2em] inline-block">
          Volver a la tienda
        </Link>
      </div>
    </div>
    </WithFooter>
  );
}
