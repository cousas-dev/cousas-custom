import { formatMoney } from "@/lib/format";
import type { OrderView } from "@/lib/shop/orders";

/**
 * Resumen de un pedido (página «Gracias»), con el diseño del carrito lateral: una pieza por fila, la
 * foto (3 / 4) a la izquierda y, al lado, el nombre con el precio a la derecha del todo y el color y
 * la cantidad debajo. Después, el envío y el total, con el importe también a la derecha del todo: así
 * todos los precios quedan alineados uno debajo de otro.
 */
export function OrderSummary({ order }: { order: OrderView }) {
  const row = (label: React.ReactNode, value: React.ReactNode) => (
    <div className="flex justify-between gap-[15px]">
      <p>{label}</p>
      <p className="shrink-0 text-right">{value}</p>
    </div>
  );
  return (
    <div className="grid gap-[50px]">
      <ul className="grid gap-y-[var(--gutter)]">
        {order.items.map((item) => {
          // En Stripe la pieza va como «Jarrón Eter · Arena» (app/api/checkout): el color, debajo.
          const [name, ...variant] = item.name.split(" · ");
          return (
            <li key={item.id} className="grid grid-cols-6 gap-x-[var(--gutter)] lg:grid-cols-3">
              {/* La foto: 2 de 6 en móvil (como en el carrito); en escritorio, una columna de la web (de 3). */}
              <div className="photo-bg relative col-span-2 aspect-[3/4] overflow-hidden lg:col-span-1">
                {item.image && (
                  // eslint-disable-next-line @next/next/no-img-element -- foto del CDN de Sanity, ya en su tamaño
                  <img src={item.image} alt="" className="absolute inset-0 size-full object-cover" />
                )}
              </div>
              <div className="col-span-4 lg:col-span-2">
                {row(name, formatMoney(item.total))}
                {variant.length > 0 && <p>{variant.join(" · ")}</p>}
                {item.quantity > 1 && <p>Cantidad: {item.quantity}</p>}
              </div>
            </li>
          );
        })}
      </ul>
      <div className="grid gap-[4px]">
        {row(<>Envío{order.shippingName && ` · ${order.shippingName}`}</>, order.shippingTotal > 0 ? formatMoney(order.shippingTotal) : "Gratis")}
        {row("Total", formatMoney(order.total))}
      </div>
    </div>
  );
}
