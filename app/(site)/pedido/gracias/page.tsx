import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLabel } from "@/components/Arrow";
import { ClearCart } from "@/components/ClearCart";
import { OrderSummary } from "@/components/OrderSummary";
import { WithFooter } from "@/components/WithFooter";
import { getRecentOrder } from "@/lib/shop/orders";

export const metadata: Metadata = {
  title: "Gracias por tu pedido",
  robots: { index: false, follow: false },
};

// Stripe manda aquí al cliente después de pagar: /pedido/gracias?session_id=<id del pago>

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

/** «Seguir comprando», como «Hacer encargo»: enlace de texto con la flecha. */
function KeepShopping() {
  return (
    <Link href="/tienda" className="link group inline-block">
      <ArrowLabel>Seguir comprando</ArrowLabel>
    </Link>
  );
}

/*
 * Con la rejilla y los tamaños de las páginas de texto (legales, 404). Escritorio (10 columnas):
 * el título en la 1-2 y, de la 3 a la 6, la introducción, las piezas (foto en la 3, nombre y
 * precio en la 4-6), el envío, el total, la dirección y «Seguir comprando». Móvil (6 columnas):
 * el título arriba y lo demás debajo, a todo el ancho.
 */
async function Thanks({ searchParams }: { searchParams: PageProps<"/pedido/gracias">["searchParams"] }) {
  const params = await searchParams;
  // El detalle (nombre, dirección…) solo los 3 primeros días; después, el texto general.
  const order = await getRecentOrder(first(params.session_id));

  if (!order) {
    return (
      <>
        <ClearCart />
        <h1 className="page-title col-span-6 mb-[25px] lg:col-span-2 lg:mb-0">Gracias por tu compra</h1>
        <div className="col-span-6 lg:col-span-4 lg:col-start-3">
          <p>Hemos recibido tu pedido. En unos minutos te llegará un correo con todos los detalles.</p>
          <div className="mt-[40px]">
            <KeepShopping />
          </div>
        </div>
      </>
    );
  }

  const date = new Intl.DateTimeFormat("es-ES", { dateStyle: "long" }).format(new Date(order.date));
  const a = order.address;

  return (
    <>
      <ClearCart />
      <h1 className="page-title col-span-6 mb-[25px] lg:col-span-2 lg:mb-0">
        Gracias{order.firstName ? `, ${order.firstName}` : ""}
      </h1>
      <div className="col-span-6 grid grid-cols-subgrid lg:col-span-4 lg:col-start-3">
        <div className="col-span-full">
          <p>
            {order.paid
              ? "Tu pedido está confirmado. Cada pieza está hecha a mano, así que la prepararemos con mimo antes de enviarla."
              : "Hemos recibido tu pedido y estamos esperando la confirmación del pago. Te avisaremos por correo en cuanto se complete."}
          </p>
          {order.email && (
            <p className="mt-[1em]">
              Te hemos enviado la confirmación a {order.email}.
            </p>
          )}
        </div>

        <OrderSummary order={order} className="col-span-full mt-[40px]" />

        <dl className="col-span-full mt-[40px] grid grid-cols-subgrid gap-y-[25px]">
          <div className="col-span-3 lg:col-span-2">
            <dt className="text-muted">Pedido</dt>
            <dd>
              {order.number}
              <br />
              {date}
            </dd>
          </div>
          {a?.line1 && (
            <div className="col-span-3 lg:col-span-2">
              <dt className="text-muted">Envío a</dt>
              <dd>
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

        <div className="col-span-full mt-[40px]">
          <KeepShopping />
        </div>
      </div>
    </>
  );
}

export default function ThanksPage({ searchParams }: PageProps<"/pedido/gracias">) {
  return (
    <WithFooter>
      <div className="page-grid items-start pb-[var(--page-bottom)] pt-[var(--content-top)] lg:pb-[200px]">
        <Suspense fallback={null}>
          <Thanks searchParams={searchParams} />
        </Suspense>
      </div>
    </WithFooter>
  );
}
