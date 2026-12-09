/**
 * Bloquea el scroll de la página mientras hay un panel abierto (carrito, menú).
 *
 * En ordenador (ratón o trackpad): `overflow: hidden` en <html>.
 * En móvil NO se toca el `overflow` del body: en Instagram, Brave, Firefox, Ecosia…
 * (navegadores con la barra de direcciones fija arriba o abajo), cambiarlo con la página
 * desplazada hacía que la cabecera fija se quedara despegada, flotando a media pantalla.
 * Con `touch: true` (carrito), en móvil se frenan los gestos de desplazar: solo se puede
 * desplazar dentro de las zonas marcadas con `data-scroll-allow` y mientras les quede
 * recorrido (si no, el gesto pasaría a la página de detrás). Sin `touch`, los propios paneles
 * lo evitan: el velo no admite gestos (`touch-none`) y sus zonas con scroll no lo pasan
 * a la página (`overscroll-contain`).
 *
 * Devuelve la función que lo desbloquea.
 */
export function lockPageScroll({ touch = false }: { touch?: boolean } = {}): () => void {
  if (typeof window === "undefined") return () => {};
  // Marca en <html> mientras está bloqueada: el scroll automático de la home (AutoScroll) no toma los
  // toques de los paneles (p. ej. pulsar una página del menú) por un arrastre de la página.
  const root = document.documentElement;
  locks++;
  root.setAttribute("data-scroll-locked", "");
  const unlockMark = () => {
    locks = Math.max(0, locks - 1);
    if (!locks) root.removeAttribute("data-scroll-locked");
  };
  const release = lock(touch);
  return () => {
    release();
    unlockMark();
  };
}

/** Paneles abiertos a la vez (menú y carrito): la marca se quita al cerrarse el último. */
let locks = 0;

function lock(touch: boolean): () => void {
  if (window.matchMedia("(pointer: fine)").matches) {
    // En <html>, no en <body>: <html> lleva overflow-x: clip (globals.css), así que el overflow del
    // body ya no pasa a la ventana y el body se volvía él mismo la caja con scroll. La cabecera
    // (sticky) se pegaba entonces al body, que está desplazado hacia arriba, y desaparecía (el logo
    // y el menú se iban al abrir el carrito con la página bajada).
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = previous;
    };
  }
  if (!touch) return () => {};

  let startY = 0;
  const onStart = (e: TouchEvent) => {
    startY = e.touches[0]?.clientY ?? 0;
  };
  const onMove = (e: TouchEvent) => {
    if (e.touches.length > 1) return; // zoom con dos dedos: se deja
    const area = (e.target as Element | null)?.closest?.("[data-scroll-allow]") as HTMLElement | null;
    const y = e.touches[0]?.clientY ?? 0;
    const dy = y - startY; // > 0: el dedo baja (se va hacia arriba)
    startY = y;
    if (dy === 0) return;
    const canScroll =
      area &&
      area.scrollHeight > area.clientHeight &&
      (dy > 0 ? area.scrollTop > 0 : area.scrollTop + area.clientHeight < area.scrollHeight - 1);
    if (!canScroll && e.cancelable) e.preventDefault();
  };
  document.addEventListener("touchstart", onStart, { passive: true });
  document.addEventListener("touchmove", onMove, { passive: false });
  return () => {
    document.removeEventListener("touchstart", onStart);
    document.removeEventListener("touchmove", onMove);
  };
}
