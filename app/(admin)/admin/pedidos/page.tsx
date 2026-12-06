import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { SelectionBar } from "@/components/admin/SelectionBar";
import { ui } from "@/components/admin/ui";
import { Flash } from "@/components/admin/Flash";
import { archiveOrders } from "@/lib/admin/actions";
import { readFlash } from "@/lib/admin/flash";
import { listOrders } from "@/lib/admin/orders";
import { requireAdmin } from "@/lib/admin/session";
import { formatMoney } from "@/lib/format";
import type { OrderStatus } from "@/lib/shop/orders";

export const metadata: Metadata = { title: "Pedidos" };

const TABS: { key: string; label: string; match: (s: OrderStatus) => boolean }[] = [
  { key: "", label: "Todos", match: () => true },
  { key: "procesando", label: "Por preparar", match: (s) => s === "paid" || s === "pending" },
  { key: "enviados", label: "Enviados", match: (s) => s === "shipped" },
  { key: "cancelados", label: "Cancelados y reembolsados", match: (s) => s === "cancelled" || s === "refunded" },
];

const date = (iso: string) =>
  new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

async function Orders({ searchParams }: { searchParams: PageProps<"/admin/pedidos">["searchParams"] }) {
  await requireAdmin();
  const params = await searchParams;
  const tab = TABS.find((t) => t.key === params.estado) ?? TABS[0];
  const after = typeof params.desde === "string" ? params.desde : undefined;
  const { rows, next } = await listOrders(after);
  const shown = rows.filter((r) => tab.match(r.status));
  const counts = Object.fromEntries(TABS.map((t) => [t.key, rows.filter((r) => t.match(r.status)).length]));
  const qs = (extra: Record<string, string | undefined>) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries({ estado: tab.key || undefined, desde: after, ...extra })) if (v) u.set(k, v);
    const s = u.toString();
    return s ? `?${s}` : "";
  };

  const flash = await readFlash();

  return (
    <>
      <Flash flash={flash} />
      {/* Filtros. */}
      <nav className="mb-5 flex flex-wrap gap-2 sm:mb-4">
        {TABS.map((t) => {
          const active = t.key === tab.key;
          return (
            <Link
              key={t.key}
              href={`/admin/pedidos${qs({ estado: t.key || undefined })}`}
              className={`shrink-0 whitespace-nowrap rounded-md border px-3 py-2 text-[13px] font-medium transition sm:py-1.5 ${
                active ? "border-[#111111] bg-[#111111] text-white" : "border-[#e5e5e5] bg-white text-[#404040] hover:bg-[#f7f7f7]"
              }`}
            >
              {t.label}
              <span className={`ml-2 ${active ? "text-white/70" : ui.muted}`}>{counts[t.key]}</span>
            </Link>
          );
        })}
      </nav>

      <div className={`${ui.card} overflow-hidden`}>
        {shown.length === 0 ? (
          <p className={`${ui.muted} px-5 py-12 text-center`}>No hay pedidos {tab.key ? `en «${tab.label}»` : "todavía"}.</p>
        ) : (
          <form id="pedidos" action={archiveOrders}>
          <SelectionBar formId="pedidos" total={shown.length} />
          {/* Móvil: la tabla se ve como una lista (cada pedido, una ficha de tres líneas). */}
          <table className="w-full text-left max-sm:block">
            <thead className="max-sm:hidden border-b border-[#e5e5e5] text-[12px] font-medium uppercase tracking-[0.02em] text-[#6b6b6b]">
              <tr>
                <th className="w-10 py-2.5 pl-5 font-medium" aria-label="Seleccionar" />
                <th className="px-3 py-2.5 font-medium">Importe</th>
                <th className="hidden px-3 py-2.5 font-medium sm:table-cell">Pedido</th>
                <th className="hidden px-3 py-2.5 font-medium md:table-cell">Piezas</th>
                <th className="hidden px-3 py-2.5 font-medium sm:table-cell">Cliente</th>
                <th className="hidden px-5 py-2.5 text-right font-medium sm:table-cell">Fecha</th>
              </tr>
            </thead>
            <tbody className="max-sm:block">
              {shown.map((o) => (
                <tr key={o.id} className="group relative border-b border-[#efefef] last:border-b-0 hover:bg-[#f7f7f7] max-sm:flex max-sm:items-start max-sm:gap-3 max-sm:px-5 max-sm:py-4">
                  {/* Por encima del enlace de la fila, para poder marcarla. */}
                  <td className="relative z-10 w-10 align-middle max-sm:block max-sm:w-auto max-sm:pt-[3px] sm:py-3 sm:pl-5">
                    <input type="checkbox" name="ids" value={o.id} aria-label={`Seleccionar ${o.number}`} className="accent-[#111111]" />
                  </td>
                  <td className="align-middle max-sm:block max-sm:min-w-0 max-sm:flex-1 sm:px-3 sm:py-3">
                    {/* Toda la fila lleva a la ficha. */}
                    <Link href={`/admin/pedidos/${o.id}`} className="absolute inset-0" aria-label={`Pedido ${o.number}`} />
                    {/* Importe (y, en móvil, la fecha a la derecha). */}
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold tabular-nums">{formatMoney(o.total, "EUR")}</span>
                        <span className="max-sm:hidden">
                          <StatusBadge status={o.status} />
                        </span>
                      </span>
                      <span className={`shrink-0 text-[13px] sm:hidden ${ui.muted}`}>{date(o.date)}</span>
                    </span>
                    {/* Móvil: el estado y, debajo, el número y el cliente (sus columnas no caben). */}
                    <span className="mt-2 block sm:hidden">
                      <StatusBadge status={o.status} />
                    </span>
                    <span className={`mt-2 block truncate text-[13px] sm:hidden ${ui.muted}`}>
                      {o.number}
                      {o.customer && ` · ${o.customer}`}
                    </span>
                  </td>
                  <td className="hidden px-3 py-3 align-middle tabular-nums text-[#404040] sm:table-cell">{o.number}</td>
                  <td className="hidden max-w-[260px] truncate px-3 py-3 align-middle text-[#404040] md:table-cell">{o.summary || "—"}</td>
                  <td className="hidden max-w-[220px] truncate px-3 py-3 align-middle sm:table-cell">
                    {o.customer}
                    {o.email && o.email !== o.customer && <span className={`block truncate text-[13px] ${ui.muted}`}>{o.email}</span>}
                  </td>
                  <td className={`hidden whitespace-nowrap px-5 py-3 text-right align-middle sm:table-cell ${ui.muted}`}>{date(o.date)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </form>
        )}
      </div>

      {(after || next) && (
        <div className="mt-4 flex justify-end gap-2">
          {after && (
            <Link href={`/admin/pedidos${qs({ desde: undefined })}`} className={ui.btnSecondary}>
              ← Más recientes
            </Link>
          )}
          {next && (
            <Link href={`/admin/pedidos${qs({ desde: next })}`} className={ui.btnSecondary}>
              Más antiguos →
            </Link>
          )}
        </div>
      )}
    </>
  );
}

/** Panel de pedidos: lista de los pagos de Stripe, con su estado. Clic: la ficha del pedido. */
export default function OrdersPage({ searchParams }: PageProps<"/admin/pedidos">) {
  return (
    <>
      <AdminHeader />
      <main className={`${ui.page} py-6 sm:py-8`}>
        <h1 className="mb-5 text-[28px] font-bold leading-[32px] tracking-[-0.01em]">Pedidos</h1>
        <Suspense fallback={<div className={`${ui.card} ${ui.muted} px-5 py-12 text-center`}>Cargando pedidos…</div>}>
          <Orders searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}
