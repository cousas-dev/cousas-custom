/**
 * Bloquea el scroll de la página mientras hay un panel abierto (carrito, menú).
 *
 * En ordenador (ratón o trackpad): `overflow: hidden` en el body.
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
  if (window.matchMedia("(pointer: fine)").matches) {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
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
