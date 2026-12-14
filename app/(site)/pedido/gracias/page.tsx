import type { Metadata } from "next";
import { Suspense } from "react";
import { ClearCart } from "@/components/ClearCart";
import { OrderSummary } from "@/components/OrderSummary";
import { ArrowLink } from "@/components/Arrow";
import { getRecentOrder } from "@/lib/shop/orders";
import { getDemoOrder, isDemoOrder } from "@/lib/shop/demo-order";

export const metadata: Metadata = {
  title: "Gracias por tu pedido",
  robots: { index: false, follow: false },
};

// Stripe manda aquí al cliente después de pagar: /pedido/gracias?session_id=<id del pago>

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Composición de «Gracias», a todo el ancho de la web salvo la primera y la última columna, y a
 * media altura de la pantalla (si es largo, empieza a 100 px y crece hacia abajo). Escritorio: a la
 * izquierda (columnas 2-4) las piezas, el envío y el total; las columnas 5-6, de respiro; a la derecha
 * (7-9) el título, el mensaje, los datos del pedido y «→ Seguir comprando». Móvil: todo seguido y «→ Seguir
 * comprando» al final del todo.
 * Bloques separados 50 px. El bloque, como mucho 1400 px de ancho (centrado).
 */
function Layout({ title, children, summary }: { title: string; children: React.ReactNode; summary?: React.ReactNode }) {
  return (
    <div className="page-grid page-top">
      <div className="col-span-6 grid w-full max-w-[1400px] content-center justify-self-center gap-y-[50px] lg:col-span-8 lg:col-start-2 lg:-mt-[calc(var(--header-h)+30px)] lg:min-h-svh lg:grid-cols-8 lg:items-start lg:gap-x-[var(--gutter)] lg:py-[calc(var(--header-h)+50px)]">
        {/* Móvil (contents): lo de la izquierda pasa a ser parte de la lista de bloques, así
            «→ Seguir comprando» (order-last) va al final del todo, después de las piezas. */}
        <div className={`contents lg:col-span-3 lg:row-start-1 lg:grid lg:gap-[50px] ${summary ? "lg:col-start-6" : ""}`}>
          <h1>{title}</h1>
          {children}
          <div className="max-lg:order-last">
            <ArrowLink href="/tienda">Seguir comprando</ArrowLink>
          </div>
        </div>
        {summary && <div className="lg:col-span-3 lg:col-start-1 lg:row-start-1">{summary}</div>}
      </div>
    </div>
  );
}

/**
 * Gracias: el título, el mensaje, el número de pedido y la
 * dirección de envío, el resumen del pedido y «→ Seguir comprando».
 */
async function Thanks({ searchParams }: { searchParams: PageProps<"/pedido/gracias">["searchParams"] }) {
  const params = await searchParams;
  // El detalle (nombre, dirección…) solo los 3 primeros días; después, el texto general.
  // ?session_id=demo: pedido de ejemplo (fuera de producción) y sin vaciar el carrito.
  const sessionId = first(params.session_id);
  const demo = isDemoOrder(sessionId);
  const order = demo ? await getDemoOrder() : await getRecentOrder(sessionId);

  if (!order) {
    return (
      <Layout title="Gracias por tu compra">
        <ClearCart />
        <p>Hemos recibido tu pedido. En unos minutos te llegará un correo con todos los detalles.</p>
      </Layout>
    );
  }

  const date = new Intl.DateTimeFormat("es-ES", { dateStyle: "long" }).format(new Date(order.date));
  const a = order.address;

  return (
    <Layout title={`Gracias${order.firstName ? `, ${order.firstName}` : ""}`} summary={<OrderSummary order={order} />}>
      {!demo && <ClearCart />}
      <div className="grid gap-[15px]">
        <p>
          {order.paid
            ? "Tu pedido está confirmado. Cada pieza está hecha a mano, así que la prepararemos con mimo antes de enviarla."
            : "Hemos recibido tu pedido y estamos esperando la confirmación del pago. Te avisaremos por correo en cuanto se complete."}
        </p>
        {order.email && <p>Te hemos enviado la confirmación a {order.email}.</p>}
      </div>
      {/* El nombre del dato en la primera columna y el dato en las otras dos (escritorio); móvil, a
          la mitad. */}
      <dl className="grid gap-[15px]">
        <div className="grid grid-cols-2 gap-x-[var(--gutter)] lg:grid-cols-3">
          <dt>Pedido</dt>
          <dd className="lg:col-span-2">
            {order.number}
            <br />
            {date}
          </dd>
        </div>
        {a?.line1 && (
          <div className="grid grid-cols-2 gap-x-[var(--gutter)] lg:grid-cols-3">
            <dt>Envío a</dt>
            <dd className="lg:col-span-2">
              {a.name}
              <br />
              {a.line1}
              {a.line2 && `, ${a.line2}`}
              <br />
              {a.postalCode} {a.city}
            </dd>
          </div>
        )}
      </dl>
    </Layout>
  );
}

export default function ThanksPage({ searchParams }: PageProps<"/pedido/gracias">) {
  return (
    // Mientras llega el pedido, un hueco del alto de la pantalla (que no asome el pie).
    <Suspense fallback={<div className="min-h-svh" />}>
      <Thanks searchParams={searchParams} />
    </Suspense>
  );
}
