"use client";

import { useEffect, useState } from "react";
import { COUNTRIES } from "@/lib/countries";
import { formatMoney } from "@/lib/format";

/**
 * Envío en el carrito lateral: país y código postal, y el precio a domicilio de Packlink PRO (el
 * más barato, más embalaje) en cuanto se escribe el código. El pago de Stripe usa ese mismo
 * destino y precio.
 * Si Packlink no está conectado o no responde, el envío se elige en el pago (zonas por peso).
 */
export type ShippingState =
  | { kind: "quote"; country: string; zip: string; price: number }
  | { kind: "fallback" }
  | null;

type Quote = { carrier: string; price: number; transitHours: number | null };
type Status =
  | { kind: "idle" }
  | { kind: "typing" }
  | { kind: "loading" }
  | { kind: "quote"; country: string; zip: string; quote: Quote }
  | { kind: "none" }
  | { kind: "closed" }
  | { kind: "fallback" }
  | { kind: "error"; message: string };

const STORE_KEY = "cousas-envio";
const remembered = () => {
  try {
    const v = JSON.parse(localStorage.getItem(STORE_KEY) ?? "{}") as { country?: string; zip?: string };
    return { country: v.country || "ES", zip: v.zip || "" };
  } catch {
    return { country: "ES", zip: "" };
  }
};
const days = (h: number | null) => (h ? `${Math.max(1, Math.ceil(h / 24))} ${h <= 24 ? "día" : "días"}` : "");

export function ShippingQuote({
  items,
  currency,
  countries,
  onChange,
}: {
  items: { key: string; quantity: number }[];
  currency: string;
  /** Países a los que se envía (Studio → Métodos de envío). */
  countries: string[];
  onChange: (s: ShippingState) => void;
}) {
  const [initial] = useState(remembered);
  const [country, setCountry] = useState(() =>
    countries.includes(initial.country) ? initial.country : countries.includes("ES") ? "ES" : (countries[0] ?? "ES"),
  );
  const [zip, setZip] = useState(initial.zip);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const itemsKey = items.map((i) => `${i.key}:${i.quantity}`).join(",");

  // El precio se pide solo, un momento después de escribir el código postal (y otra vez si cambia
  // el país o lo que hay en el carrito, que cambia el peso).
  useEffect(() => {
    const z = zip.trim();
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      // País sin envío (Studio → Métodos de envío → «Países de envío»): se dice sin preguntar nada.
      if (!countries.includes(country)) return setStatus({ kind: "closed" });
      if (z.length < 3) return setStatus((s) => (s.kind === "idle" ? s : { kind: "typing" }));
      setStatus({ kind: "loading" });
      try {
        const res = await fetch("/api/shipping/quote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ country, zip: z, items }),
          signal: ctrl.signal,
        });
        const data = (await res.json().catch(() => ({}))) as { quote?: Quote; closed?: boolean; none?: boolean; fallback?: boolean; error?: string };
        if (data.quote) {
          setStatus({ kind: "quote", country, zip: z, quote: data.quote });
          try {
            localStorage.setItem(STORE_KEY, JSON.stringify({ country, zip: z }));
          } catch {}
        } else if (data.closed) setStatus({ kind: "closed" });
        else if (data.none) setStatus({ kind: "none" });
        else if (data.fallback) setStatus({ kind: "fallback" });
        else setStatus({ kind: "error", message: data.error || "No se ha podido calcular el envío." });
      } catch {
        if (!ctrl.signal.aborted) setStatus({ kind: "error", message: "No se ha podido calcular el envío." });
      }
    }, 500);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [country, zip, itemsKey]);

  useEffect(() => {
    if (status.kind === "quote") onChange({ kind: "quote", country: status.country, zip: status.zip, price: status.quote.price });
    else if (status.kind === "fallback") onChange({ kind: "fallback" });
    else onChange(null);
  }, [status, onChange]);

  return (
    <div className="col-span-6 border-b border-line py-[15px] lg:col-span-4 lg:col-start-1">
      <div className="flex items-baseline gap-[15px]">
        <p className="shrink-0">Envío a</p>
        <select
          aria-label="País"
          value={country}
          onChange={(e) => {
            setCountry(e.target.value);
            setStatus({ kind: "typing" });
          }}
          className="min-w-0 flex-1 appearance-none rounded-none border-b border-soft bg-transparent py-[2px] outline-none"
        >
          {COUNTRIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.title}
            </option>
          ))}
        </select>
        <input
          aria-label="Código postal"
          placeholder="Código postal"
          autoComplete="postal-code"
          value={zip}
          maxLength={10}
          onChange={(e) => {
            setZip(e.target.value);
            setStatus({ kind: "typing" });
          }}
          className="w-[110px] min-w-0 rounded-none border-b border-soft bg-transparent py-[2px] outline-none placeholder:text-muted"
        />
      </div>
      <div className="mt-[10px] flex items-baseline justify-between gap-[15px] text-xs text-muted" aria-live="polite">
        {/* El aviso solo antes de escribir nada; mientras se escribe, la línea queda en blanco (sin saltos). */}
        {status.kind === "idle" && <p>Escribe tu código postal para ver el envío.</p>}
        {status.kind === "typing" && <p aria-hidden="true">&nbsp;</p>}
        {status.kind === "loading" && <p>Calculando…</p>}
        {status.kind === "quote" && (
          <>
            <p>A domicilio · {[status.quote.carrier, days(status.quote.transitHours)].filter(Boolean).join(", ")}</p>
            <p className="shrink-0 text-md text-foreground">{formatMoney(status.quote.price, currency)}</p>
          </>
        )}
        {status.kind === "none" && <p>No hay envío a ese destino. Escríbenos y lo vemos.</p>}
        {status.kind === "closed" && <p>Por ahora no hacemos envíos a {COUNTRIES.find((c) => c.value === country)?.title ?? "ese país"}.</p>}
        {status.kind === "fallback" && <p>El envío se elige en el pago.</p>}
        {status.kind === "error" && <p className="text-red-700">{status.message}</p>}
      </div>
    </div>
  );
}
