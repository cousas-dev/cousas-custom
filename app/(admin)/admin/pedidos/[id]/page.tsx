import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { Flash } from "@/components/admin/Flash";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { ui } from "@/components/admin/ui";
import { archiveOrders, cancelOrder, createPacklinkShipment, markShipped, refundOrder, resendShipped, saveNote, saveTracking } from "@/lib/admin/actions";
import { readFlash } from "@/lib/admin/flash";
import { requireAdmin } from "@/lib/admin/session";
import { formatMoney } from "@/lib/format";
import { getOrderFromSession } from "@/lib/shop/orders";
import { orderWeightKg } from "@/lib/shop/stock";
import { PACKLINK_PRO_URL, packlinkEnabled } from "@/lib/packlink";

export const metadata: Metadata = { title: "Pedido" };

/**
 * Miniatura de una foto del pedido. La foto viene de Stripe con su tamaño ya en la dirección
 * (…?w=600&fm=jpg&q=85, ver app/api/checkout): se cambia el ancho, no se añade otro «?».
 */
function thumb(src: string) {
  try {
    const u = new URL(src);
    u.searchParams.set("w", "120");
    return u.toString();
  } catch {
    return src;
  }
}

const country = (code: string) => {
  try {
    return new Intl.DisplayNames(["es"], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
};

function Card({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className={ui.card}>
      <div className={ui.cardHead}>
        <h2 className={ui.cardTitle}>{title}</h2>
        {action}
      </div>
      <div className={ui.cardBody}>{children}</div>
    </section>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[7.5rem_1fr] gap-3 py-1.5">
      <dt className={ui.muted}>{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}

async function Order({ params }: PageProps<"/admin/pedidos/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const o = await getOrderFromSession(id);
  if (!o) notFound();
  const a = o.address;
  const closed = o.status === "cancelled" || o.status === "refunded";
  const weight = await orderWeightKg(o.itemKeys).catch(() => 0);
  const kg = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 2 }).format(weight);

  const date = new Intl.DateTimeFormat("es-ES", { dateStyle: "long", timeStyle: "short" }).format(new Date(o.date));
  const subtotal = o.items.reduce((n, i) => n + i.total, 0);
  const pendingRefund = o.total - o.refunded;
  const flash = await readFlash();

  return (
    <>
      <Link href="/admin/pedidos" className={`${ui.link} text-[13px] font-medium`}>
        ← Pedidos
      </Link>

      {/* Cabecera: importe y estado. */}
      <div className="mb-6 mt-3 border-b border-[#e5e5e5] pb-6">
        <p className={`${ui.muted} text-[13px]`}>Pedido {o.number}</p>
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <h1 className="text-[28px] font-bold leading-[32px] tracking-[-0.01em] tabular-nums">{formatMoney(o.total, "EUR")}</h1>
          <StatusBadge status={o.status} />
        </div>
        <p className={`${ui.muted} mt-2`}>
          {date}
          {a?.name && ` · ${a.name}`}
        </p>
      </div>

      <Flash flash={flash} />

      <div className="grid items-start gap-8 sm:gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="grid gap-8 sm:gap-6">
          {/* Piezas e importes. */}
          <Card title="Piezas">
            <ul className="-mt-1">
              {o.items.map((i) => (
                <li key={i.id} className="flex items-center gap-4 border-b border-[#efefef] py-4 last:border-b-0 sm:py-3">
                  {i.image ? (
                    // eslint-disable-next-line @next/next/no-img-element -- foto del CDN de Sanity
                    <img src={thumb(i.image)} alt="" width={40} className="w-10 rounded border border-[#e5e5e5]" />
                  ) : (
                    <span className="block h-12 w-10 rounded bg-[#efefef]" />
                  )}
                  <span className="flex-1">
                    {i.name}
                    {i.quantity > 1 && <span className={ui.muted}> × {i.quantity}</span>}
                    {i.variant && <span className={`block text-[13px] ${ui.muted}`}>{i.variant}</span>}
                  </span>
                  <span className="tabular-nums">{formatMoney(i.total, "EUR")}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-2 grid grid-cols-[1fr_auto] gap-y-1.5 border-t border-[#e5e5e5] pt-3 tabular-nums">
              <dt className={ui.muted}>Subtotal</dt>
              <dd className="text-right">{formatMoney(subtotal, "EUR")}</dd>
              {o.discountTotal > 0 && (
                <>
                  <dt className={ui.muted}>Descuento</dt>
                  <dd className="text-right">−{formatMoney(o.discountTotal, "EUR")}</dd>
                </>
              )}
              <dt className={ui.muted}>Envío{o.shippingName && ` (${o.shippingName})`}</dt>
              <dd className="text-right">{o.shippingTotal ? formatMoney(o.shippingTotal, "EUR") : "Gratis"}</dd>
              <dt className="font-semibold">Total</dt>
              <dd className="text-right font-semibold">{formatMoney(o.total, "EUR")}</dd>
              {o.refunded > 0 && (
                <>
                  <dt className={ui.muted}>Reembolsado</dt>
                  <dd className={`text-right ${ui.muted}`}>−{formatMoney(o.refunded, "EUR")}</dd>
                </>
              )}
            </dl>
          </Card>

          {/* Envío: seguimiento y «Marcar como enviado». */}
          {!closed && (
            <Card title="Envío" action={o.status === "shipped" ? <StatusBadge status="shipped" /> : undefined}>
              <form className="grid gap-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="grid gap-1.5">
                    <span className={ui.label}>Transportista</span>
                    <input name="tracking_carrier" defaultValue={o.tracking.carrier} placeholder="Correos, SEUR…" className={ui.input} />
                  </label>
                  <label className="grid gap-1.5">
                    <span className={ui.label}>Número de seguimiento</span>
                    <input name="tracking_number" defaultValue={o.tracking.number} className={ui.input} />
                  </label>
                </div>
                <label className="grid gap-1.5">
                  <span className={ui.label}>Enlace de seguimiento</span>
                  <input name="tracking_url" type="url" defaultValue={o.tracking.url} placeholder="https://…" className={ui.input} />
                </label>
                <div className="grid gap-3 pt-1 sm:flex sm:flex-wrap sm:items-center">
                  {o.status !== "shipped" && (
                    <SubmitButton
                      formAction={markShipped.bind(null, o.id)}
                      confirm={{
                        title: "Marcar como enviado",
                        message: o.email
                          ? `Le llegará a ${o.email} el correo «Tu pedido está en camino» con el seguimiento.`
                          : "Este pedido no tiene correo: no se avisará al cliente.",
                        label: "Marcar como enviado",
                      }}
                    >
                      Marcar como enviado y avisar
                    </SubmitButton>
                  )}
                  {o.status === "shipped" && o.email && (
                    <SubmitButton
                      formAction={resendShipped.bind(null, o.id)}
                      confirm={{
                        title: "Volver a enviar el aviso",
                        message: `Se guardará el seguimiento y le llegará otra vez a ${o.email} el correo «Tu pedido está en camino» con los datos de ahora.`,
                        label: "Guardar y reenviar",
                      }}
                    >
                      Guardar y volver a avisar
                    </SubmitButton>
                  )}
                  <SubmitButton formAction={saveTracking.bind(null, o.id)} className={ui.btnSecondary}>
                    {o.status === "shipped" ? "Guardar el seguimiento" : "Guardar sin avisar"}
                  </SubmitButton>
                </div>
              </form>
            </Card>
          )}

          {/* Reembolsar o cancelar. */}
          {!closed && (
            <Card title="Reembolso y cancelación">
              <div className="grid gap-8 sm:grid-cols-2 sm:gap-6">
                <form action={refundOrder.bind(null, o.id)} className="grid content-start gap-3">
                  <p>
                    <span className="font-medium">Reembolsar</span>
                    <span className={`block ${ui.muted}`}>Devuelve {formatMoney(pendingRefund, "EUR")} en Stripe a la tarjeta del cliente.</span>
                  </p>
                  <Options />
                  <SubmitButton
                    className={`${ui.btnDanger} justify-self-start`}
                    confirm={{
                      title: `Reembolsar ${formatMoney(pendingRefund, "EUR")}`,
                      message: "Se devolverá el importe a la tarjeta del cliente desde Stripe. No se puede deshacer.",
                      label: "Reembolsar",
                      danger: true,
                    }}
                  >
                    Reembolsar {formatMoney(pendingRefund, "EUR")}
                  </SubmitButton>
                </form>
                <form action={cancelOrder.bind(null, o.id)} className="grid content-start gap-3">
                  <p>
                    <span className="font-medium">Cancelar sin reembolsar</span>
                    <span className={`block ${ui.muted}`}>Por ejemplo, si el dinero ya se ha devuelto desde Stripe.</span>
                  </p>
                  <Options />
                  <SubmitButton className={`${ui.btnSecondary} justify-self-start`} confirm={{
                      title: "Cancelar el pedido",
                      message: "El pedido pasará a «Cancelado». El dinero no se devuelve: si hace falta, usa «Reembolsar».",
                      label: "Cancelar pedido",
                      danger: true,
                    }}>
                    Cancelar pedido
                  </SubmitButton>
                </form>
              </div>
            </Card>
          )}

        </div>

        {/* Lateral: cliente, dirección, nota y Stripe. */}
        <aside className="grid gap-8 sm:gap-6">
          <Card title="Cliente">
            <dl className="-my-1.5">
              <Row label="Nombre">{a?.name || "—"}</Row>
              <Row label="Correo">
                {o.email ? (
                  <a href={`mailto:${o.email}`} className={ui.link}>
                    {o.email}
                  </a>
                ) : (
                  "—"
                )}
              </Row>
              <Row label="Teléfono">
                {o.phone ? (
                  <a href={`tel:${o.phone}`} className={ui.link}>
                    {o.phone}
                  </a>
                ) : (
                  "—"
                )}
              </Row>
            </dl>
          </Card>

          {a && (
            <Card title="Dirección de envío">
              {/* Un clic la selecciona entera, para copiarla en la etiqueta. */}
              <p className="select-all">
                {[a.name, a.line1, a.line2, `${a.postalCode} ${a.city}`, a.state, country(a.country)].filter(Boolean).map((l, n) => (
                  <span key={n} className="block">
                    {l}
                  </span>
                ))}
              </p>
              <p className={`mt-3 ${ui.muted}`}>Peso del paquete: {kg} kg</p>
            </Card>
          )}

          {packlinkEnabled() && !closed && (
            <Card title="Packlink PRO">
              {o.packlinkRef ? (
                <div className="grid gap-3">
                  <p>
                    Envío creado: <span className="font-medium">{o.packlinkRef}</span>
                  </p>
                  <p className={ui.muted}>Complétalo en Packlink: transportista, pago y etiqueta. Luego pega aquí el seguimiento.</p>
                  <a href={PACKLINK_PRO_URL} target="_blank" rel="noopener noreferrer" className={`${ui.btnSecondary} justify-self-start`}>
                    Abrir Packlink PRO ↗
                  </a>
                </div>
              ) : (
                <form action={createPacklinkShipment.bind(null, o.id)} className="grid gap-3">
                  {o.packlinkError ? (
                    <p className="text-[13px] text-[#a41c4e]">No se pudo crear al pagar: {o.packlinkError}</p>
                  ) : (
                    <p className={ui.muted}>Todavía no se ha creado el envío.</p>
                  )}
                  <SubmitButton className={`${ui.btnPrimary} justify-self-start`}>Crear envío en Packlink</SubmitButton>
                </form>
              )}
            </Card>
          )}

          <Card title="Nota interna">
            <form action={saveNote.bind(null, o.id)} className="grid gap-3">
              <textarea name="note" defaultValue={o.note} rows={4} maxLength={480} placeholder="Solo la ves tú." className={ui.input} />
              <SubmitButton className={`${ui.btnSecondary} justify-self-start`}>Guardar nota</SubmitButton>
            </form>
          </Card>

          <a href={o.stripeUrl} target="_blank" rel="noopener noreferrer" className={`${ui.link} text-[13px] font-medium`}>
            Ver el pago en Stripe ↗
          </a>

          {/* Quitarlo del panel (p. ej. pedidos de prueba): sigue en Stripe. */}
          <form action={archiveOrders}>
            <input type="hidden" name="ids" value={o.id} />
            <SubmitButton
              className="text-[13px] font-medium text-[#df1b41] transition hover:text-[#a41c4e]"
              confirm={{
                title: "Eliminar del panel",
                message: "El pedido dejará de salir aquí, pero seguirá en Stripe con todos sus datos.",
                label: "Eliminar del panel",
                danger: true,
              }}
            >
              Eliminar del panel
            </SubmitButton>
          </form>
        </aside>
      </div>
    </>
  );
}

function Options() {
  return (
    <div className="grid gap-2 text-[13px] text-[#404040]">
      <label className="flex items-center gap-2 py-1 sm:py-0">
        <input type="checkbox" name="restock" defaultChecked className="accent-[#111111]" /> Volver a poner las piezas a la venta
      </label>
      <label className="flex items-center gap-2 py-1 sm:py-0">
        <input type="checkbox" name="notify" defaultChecked className="accent-[#111111]" /> Avisar al cliente por correo
      </label>
    </div>
  );
}

/** Ficha de un pedido del panel: piezas, envío (seguimiento), reembolso, cliente y nota. */
export default function OrderPage(props: PageProps<"/admin/pedidos/[id]">) {
  return (
    <>
      <AdminHeader />
      <main className={`${ui.page} py-6 sm:py-8`}>
        <Suspense fallback={<div className={`${ui.card} ${ui.muted} px-5 py-12 text-center`}>Cargando el pedido…</div>}>
          <Order {...props} />
        </Suspense>
      </main>
    </>
  );
}
