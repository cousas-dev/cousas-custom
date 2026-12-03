import type { OrderStatus } from "@/lib/shop/orders";

export const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Pago pendiente",
  paid: "Procesando",
  shipped: "Enviado",
  cancelled: "Cancelado",
  refunded: "Reembolsado",
};

// Colores de los estados: naranja, por hacer; verde, enviado; gris, cerrado.
const TONE: Record<OrderStatus, string> = {
  pending: "bg-[#fff1e0] text-[#b45309] ring-1 ring-inset ring-[#f5c38a]",
  paid: "bg-[#fff1e0] text-[#b45309]",
  shipped: "bg-[#d7f7c2] text-[#05690d]",
  cancelled: "bg-[#efefef] text-[#525252]",
  refunded: "bg-[#efefef] text-[#525252]",
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded px-1.5 py-px text-[12px] font-medium leading-[18px] ${TONE[status]}`}>
      {STATUS_LABEL[status]}
    </span>
  );
}
