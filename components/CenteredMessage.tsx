/**
 * Mensaje corto en el centro de la pantalla (página no encontrada): el título, el texto y el
 * enlace, uno debajo de otro y centrados, sin la composición en columnas de las demás páginas.
 * Escritorio: ocupa el hueco entre la cabecera y el pie (main crece hasta llenar la pantalla,
 * globals.css), así que el pie se ve sin hacer scroll (como mínimo 200 px, en pantallas muy bajas).
 * Móvil: ocupa toda la pantalla bajo la cabecera y el pie queda debajo, al hacer scroll.
 */
export function CenteredMessage({ title, children }: { title: React.ReactNode; children: React.ReactNode }) {
  return (
    <>
      <div aria-hidden="true" className="min-h-[calc(100svh-var(--header-h))] lg:min-h-[200px]" />
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-[15px] px-[var(--margin)] text-center">
        <h1>{title}</h1>
        {children}
      </div>
    </>
  );
}
