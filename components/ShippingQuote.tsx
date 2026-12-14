"use client";

import { useEffect, useState } from "react";
import { COUNTRIES } from "@/lib/countries";
import { formatMoney } from "@/lib/format";
import { validZip } from "@/lib/postcodes";

/**
 * Envío en el carrito lateral: país y código postal, y el precio a domicilio de Packlink PRO (el
 * más barato, más embalaje) en cuanto se escribe el código. El pago de Stripe usa ese mismo
 * destino y precio. Si Packlink no responde, se avisa y no se puede pagar hasta que dé precio.
 * Debajo, un código de envío gratis (Studio → Métodos de envío): si vale, el envío sale «Gratis».
 */
export type ShippingState = { kind: "quote"; country: string; zip: string; price: number; code?: string } | null;

type Quote = { carrier: string; price: number; transitHours: number | null; free?: boolean };
type Status =
  | { kind: "idle" }
  | { kind: "typing" }
  | { kind: "loading" }
  | { kind: "quote"; country: string; zip: string; quote: Quote; code: string; codeInvalid: boolean }
  | { kind: "none" }
  | { kind: "closed" }
  | { kind: "badZip" }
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
  const [code, setCode] = useState("");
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
      // Formato del país (lib/postcodes.ts): un código mal escrito se dice sin preguntar a Packlink.
      if (!validZip(country, z)) return setStatus({ kind: "badZip" });
      setStatus({ kind: "loading" });
      try {
        const res = await fetch("/api/shipping/quote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ country, zip: z, items, code: code.trim() || undefined }),
          signal: ctrl.signal,
        });
        const data = (await res.json().catch(() => ({}))) as { quote?: Quote; closed?: boolean; none?: boolean; codeInvalid?: boolean; error?: string };
        if (data.quote) {
          setStatus({ kind: "quote", country, zip: z, quote: data.quote, code: data.quote.free ? code.trim() : "", codeInvalid: !!data.codeInvalid });
          try {
            localStorage.setItem(STORE_KEY, JSON.stringify({ country, zip: z }));
          } catch {}
        } else if (data.closed) setStatus({ kind: "closed" });
        else if (data.none) setStatus({ kind: "none" });
        else if (res.status === 400) setStatus({ kind: "badZip" });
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
  }, [country, zip, itemsKey, code]);

  useEffect(() => {
    if (status.kind === "quote")
      onChange({ kind: "quote", country: status.country, zip: status.zip, price: status.quote.price, ...(status.code ? { code: status.code } : {}) });
    else onChange(null);
  }, [status, onChange]);

  // Campos como los del formulario de encargos: el texto y una línea fina debajo.
  const field = "block w-full rounded-none border-b border-current bg-transparent pb-[6px] outline-none placeholder:text-current";
  return (
    <div className="grid gap-[15px]">
      {/* País y código postal, cada uno en una mitad. */}
      <div className="grid grid-cols-2 gap-x-[var(--gutter)]">
        <div className="relative">
          <select
            aria-label="País de envío"
            value={country}
            onChange={(e) => {
              setCountry(e.target.value);
              setStatus({ kind: "typing" });
            }}
            className={`${field} appearance-none pr-[20px]`}
          >
            {/* Solo los países de envío marcados en el Studio (Métodos de envío). */}
            {COUNTRIES.filter((c) => countries.includes(c.value)).map((c) => (
              <option key={c.value} value={c.value}>
                {c.title}
              </option>
            ))}
          </select>
          <svg viewBox="0 0 10 6" width="10" height="6" aria-hidden="true" className="pointer-events-none absolute right-0 top-[5px]">
            <path d="M.4.4 5 5 9.6.4" fill="none" stroke="currentColor" strokeWidth="0.75" />
          </svg>
        </div>
        <input
          aria-label="Código postal"
          placeholder="Código postal"
          autoComplete="postal-code"
          inputMode="text"
          value={zip}
          maxLength={10}
          onChange={(e) => {
            setZip(e.target.value);
            setStatus({ kind: "typing" });
          }}
          aria-invalid={status.kind === "badZip" || undefined}
          className={field}
        />
      </div>
      {/* Una línea: el envío y su precio a la derecha, o el aviso. Mientras se escribe, en blanco
          (sin saltos). */}
      <div aria-live="polite" className="flex min-h-[1lh] justify-between gap-[15px]">
        {status.kind === "idle" && <p>Envío: escribe tu código postal.</p>}
        {status.kind === "loading" && <p>Calculando el envío…</p>}
        {status.kind === "quote" && (
          <>
            <p>Envío a domicilio · {[status.quote.carrier, days(status.quote.transitHours)].filter(Boolean).join(", ")}</p>
            <p className="shrink-0">{status.quote.free ? "Gratis" : formatMoney(status.quote.price, currency)}</p>
          </>
        )}
        {status.kind === "none" && <p>No hay envío a ese destino. Escríbenos y lo vemos.</p>}
        {status.kind === "closed" && <p>Por ahora no hacemos envíos a {COUNTRIES.find((c) => c.value === country)?.title ?? "ese país"}.</p>}
        {status.kind === "badZip" && <p className="text-[var(--error)]">Revisa el código postal.</p>}
        {status.kind === "error" && <p className="text-[var(--error)]">{status.message}</p>}
      </div>
      {/* Código de envío gratis: se comprueba al escribirlo (con el precio del envío). */}
      <div className="grid gap-[6px]">
        <input
          aria-label="Código de envío gratis"
          placeholder="Código de envío gratis"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          value={code}
          maxLength={40}
          onChange={(e) => {
            setCode(e.target.value);
            if (zip.trim().length >= 3) setStatus({ kind: "typing" });
          }}
          aria-invalid={(status.kind === "quote" && status.codeInvalid) || undefined}
          className={`${field} uppercase placeholder:normal-case`}
        />
        {status.kind === "quote" && status.codeInvalid && <p className="text-[var(--error)]">Este código no es válido o ha caducado.</p>}
        {status.kind === "quote" && status.quote.free && <p>Código aplicado: envío gratis.</p>}
      </div>
    </div>
  );
}
