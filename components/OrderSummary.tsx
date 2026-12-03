import { formatMoney } from "@/lib/format";
import type { OrderView } from "@/lib/shop/orders";

/**
 * Resumen de un pedido (página «Gracias»), como el carrito lateral: cada pieza con su foto (3 / 4;
 * móvil, de 2 columnas; escritorio, de 1) y, a su derecha, el nombre y el precio; líneas finas entre filas; debajo, el envío y el total.
 * Va dentro de una rejilla de la web (subgrid): ocupa las columnas que le dé la página.
 */
export function OrderSummary({ order, className = "" }: { order: OrderView; className?: string }) {
  return (
    <div className={`grid grid-cols-subgrid ${className}`}>
      <ul className="col-span-full grid grid-cols-subgrid border-t border-line">
        {order.items.map((item) => (
          <li key={item.id} className="col-span-full grid grid-cols-subgrid items-center border-b border-line py-[15px]">
            <div className="relative col-span-2 aspect-[3/4] overflow-hidden bg-background-dark lg:col-span-1">
              {item.image && (
                // eslint-disable-next-line @next/next/no-img-element -- foto del CDN de Sanity, ya en su tamaño
                <img src={item.image} alt="" className="absolute inset-0 h-full w-full object-cover" />
              )}
            </div>
            <div className="col-span-4 flex min-w-0 items-baseline justify-between gap-[15px] lg:col-span-3">
              <p className="min-w-0">
                {item.name}
                {item.quantity > 1 && <span className="text-muted"> × {item.quantity}</span>}
              </p>
              <p className="shrink-0">{formatMoney(item.total)}</p>
            </div>
          </li>
        ))}
      </ul>
      <dl className="col-span-full">
        <div className="flex items-baseline justify-between gap-[15px] border-b border-line py-[15px]">
          <dt>Envío{order.shippingName && <span className="text-muted"> ({order.shippingName})</span>}</dt>
          <dd>{order.shippingTotal > 0 ? formatMoney(order.shippingTotal) : "Gratis"}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-[15px] border-b border-line py-[15px]">
          <dt>Total</dt>
          <dd>{formatMoney(order.total)}</dd>
        </div>
      </dl>
    </div>
  );
}
