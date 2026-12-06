import { ArrowLink } from "@/components/Arrow";
import { MessagePage } from "@/components/MessagePage";

/** Página no encontrada (fichas o páginas que no existen), con la composición de la web. */
export default function NotFound() {
  return (
    <MessagePage title="No encontrada">
      <p>Esta página no existe o ya no está disponible.</p>
      <ArrowLink href="/tienda">Ir a la tienda</ArrowLink>
    </MessagePage>
  );
}
