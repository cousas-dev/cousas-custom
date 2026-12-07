import { ArrowLink } from "@/components/Arrow";
import { CenteredMessage } from "@/components/CenteredMessage";

/** Página no encontrada (fichas o páginas que no existen): el mensaje en el centro de la pantalla. */
export default function NotFound() {
  return (
    <CenteredMessage title="No encontrada">
      <p>Esta página no existe o ya no está disponible.</p>
      <ArrowLink href="/tienda">Ir a la tienda</ArrowLink>
    </CenteredMessage>
  );
}
