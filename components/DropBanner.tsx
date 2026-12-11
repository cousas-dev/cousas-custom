"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { setShopClosed } from "@/lib/cart-store";

const pad = (n: number) => String(n).padStart(2, "0");

/** Tiempo que falta: días : horas : minutos : segundos («27 : 06 : 32 : 40»). */
function remaining(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  return [
    Math.floor(s / 86400),
    Math.floor((s % 86400) / 3600),
    Math.floor((s % 3600) / 60),
    s % 60,
  ]
    .map(pad)
    .join(" : ");
}

/** Fecha corta del drop: «15.11.26» (hora de España). */
function shortDate(iso: string): string {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("es-ES", {
      day: "2-digit",
      month: "2-digit",
      year: "2-digit",
      timeZone: "Europe/Madrid",
    })
      .formatToParts(new Date(iso))
      .map((x) => [x.type, x.value]),
  );
  return `${p.day}.${p.month}.${p.year}`;
}

/** Enlace para crear el evento en Google Calendar (1 hora desde el drop). */
function googleCalendarUrl(
  name: string,
  iso: string,
  description: string,
): string {
  const fmt = (d: Date) =>
    d
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}/, "");
  const start = new Date(iso);
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `Cousas: ${name}`,
    dates: `${fmt(start)}/${fmt(end)}`,
    details: [description, window.location.origin].filter(Boolean).join("\n\n"),
    location: window.location.origin,
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

/**
 * Anuncio del próximo drop en la home (en el centro de la pantalla, sobre las fotos desenfocadas):
 * colección, fecha y debajo la cuenta atrás. Al pulsarlo se
 * abre Google Calendar con el evento ya rellenado, para guardarlo. Al llegar a cero desaparece (la
 * tienda se abre sola: components/DropGate.tsx).
 */
export function DropBanner({
  name,
  date,
  description,
}: {
  name: string;
  date: string;
  description: string;
}) {
  const target = new Date(date).getTime();
  const [now, setNow] = useState<number | null>(null);

  // Mientras el drop está anunciado la tienda está cerrada: fuera el carrito (también el de la
  // cabecera que ya estuviera pintada). Al llegar a cero se vuelve a abrir.
  const live = now === null || now < target;
  useEffect(() => {
    setShopClosed(live);
  }, [live]);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Al llegar a cero, la home se vuelve a pedir: sin la capa del drop y con las fotos llevando a la tienda.
  const router = useRouter();
  const ended = now !== null && now >= target;
  useEffect(() => {
    if (ended) router.refresh();
  }, [ended, router]);

  if (ended) return null;

  const lines = (
    <>
      <span>
        {name} / {shortDate(date)}
      </span>
      {/* Hasta que el navegador sabe la hora, un hueco invisible del mismo tamaño: la línea no
          aparece de golpe ni mueve el texto. */}
      <span className={`${now === null ? "invisible" : ""}`}>
        {now === null ? "00 : 00 : 00 : 00" : remaining(target - now)}
      </span>
    </>
  );

  // Al pulsarlo, Google Calendar con el evento ya rellenado.
  return (
    <button
      type="button"
      data-no-hover
      // Zona de hover y de clic más grande que el texto: 30 px de relleno alrededor (con margen
      // negativo, para que el texto no se mueva).
      className="-m-[30px] grid justify-items-center p-[30px] text-center"
      onClick={() => window.open(googleCalendarUrl(name, date, description), "_blank", "noopener,noreferrer")}
    >
      {lines}
    </button>
  );
}
