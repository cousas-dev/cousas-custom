/**
 * Páginas de mensaje (gracias por el pedido, no encontrada, error), con la composición de la web.
 * Escritorio: el título en la columna 1 y el contenido en la 7-9, los dos a media altura de la
 * pantalla (el contenido, si es largo, empieza a 100 px y crece hacia abajo). Móvil: el título y
 * debajo el contenido.
 */
export function MessagePage({ title, children }: { title: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="page-grid page-top">
      <div className="col-span-6 lg:col-span-1">
        <h1 className="center-sticky max-lg:text-[14px]">{title}</h1>
      </div>
      <div className="col-span-6 mt-[40px] lg:col-span-3 lg:col-start-7 lg:row-start-1 lg:mt-0">
        {/* Caja del alto de la pantalla desde su borde de arriba (como .center-sticky) y el contenido
            centrado dentro, con 100 px arriba y abajo por si es largo. */}
        <div className="grid content-center gap-[30px] lg:-mt-[calc(var(--header-h)+50px)] lg:min-h-svh lg:py-[calc(var(--header-h)+50px)]">{children}</div>
      </div>
    </div>
  );
}
