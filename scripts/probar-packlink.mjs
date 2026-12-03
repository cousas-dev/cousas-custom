// Pruebas de la conexión con Packlink PRO (lee PACKLINK_API_KEY de .env.local).
// Uso, desde cousas-custom:
//   node scripts/probar-packlink.mjs tarifas [CP origen] [CP destino]
//       Tarifas de un paquete de 1 kg (20 × 20 × 20 cm). No crea nada.
//   node scripts/probar-packlink.mjs puntos <id del servicio> [CP destino]
//       Puntos de recogida cercanos de un servicio (el id sale en «tarifas»). No crea nada.
//   node scripts/probar-packlink.mjs borrador [CP origen] [CP destino]
//       Crea UN envío de prueba en borrador («PRUEBA COUSAS»), sin pagar. Bórralo después en Packlink.
import { readFileSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync(".env.local", "utf8")
    .split("\n")
    .map((l) => l.match(/^([A-Z_]+)=(.*)$/))
    .filter(Boolean)
    .map((m) => [m[1], m[2].trim()]),
);
const KEY = env.PACKLINK_API_KEY;
if (!KEY) throw new Error("Falta PACKLINK_API_KEY en .env.local");
const API = "https://api.packlink.com/v1";

async function call(path, init = {}) {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { Authorization: KEY, Accept: "application/json", "Content-Type": "application/json" },
  });
  const text = await res.text();
  console.log(`${init.method ?? "GET"} ${path.split("?")[0]} → ${res.status}`);
  try {
    return JSON.parse(text);
  } catch {
    console.log(text.slice(0, 600));
    return null;
  }
}

const [cmd = "tarifas", a1, a2] = process.argv.slice(2);

if (cmd === "tarifas") {
  const from = a1 ?? "46930";
  const to = a2 ?? "28001";
  const q = new URLSearchParams({
    "from[country]": "ES", "from[zip]": from, "to[country]": "ES", "to[zip]": to,
    "packages[0][width]": "20", "packages[0][height]": "20", "packages[0][length]": "20", "packages[0][weight]": "1",
  });
  const data = await call(`/services?${q}`);
  if (!Array.isArray(data)) {
    console.log(JSON.stringify(data, null, 2)?.slice(0, 1500));
  } else {
    console.log(`Servicios: ${data.length}\n`);
    for (const s of data.slice(0, 20)) {
      console.log(
        `· [${s.id}] ${s.carrier_name} · ${s.name} · ${s.price?.total_price ?? "?"} € · ` +
          `${s.delivery_to_parcelshop ? "entrega en punto" : "entrega a domicilio"} · ` +
          `${s.dropoff ? "se deja en punto" : "recogida en origen"}${s.transit_hours ? ` · ${s.transit_hours} h` : ""}`,
      );
    }
    console.log("\nCampos de un servicio:", Object.keys(data[0] ?? {}).join(", "));
  }
} else if (cmd === "puntos") {
  if (!a1) throw new Error("Falta el id del servicio (sale en «tarifas»).");
  const data = await call(`/dropoffs/${encodeURIComponent(a1)}/ES/${encodeURIComponent(a2 ?? "28001")}`);
  if (!Array.isArray(data)) {
    console.log(JSON.stringify(data, null, 2)?.slice(0, 1500));
  } else {
    console.log(`Puntos: ${data.length}\n`);
    for (const p of data.slice(0, 8)) console.log(`· [${p.id}] ${p.commerce_name ?? p.name ?? ""} · ${p.address ?? ""} · ${p.zip ?? ""} ${p.city ?? ""}`);
    console.log("\nCampos de un punto:", Object.keys(data[0] ?? {}).join(", "));
  }
} else if (cmd === "borrador") {
  const person = (zip, city) => ({
    name: "PRUEBA", surname: "COUSAS", street1: "Calle de prueba 1", zip_code: zip, city, country: "ES",
    phone: "600000000", email: "prueba@example.com",
  });
  const data = await call("/shipments", {
    method: "POST",
    body: JSON.stringify({
      shipment_custom_reference: "PRUEBA-COUSAS",
      source: "cousas-web",
      from: person(a1 ?? "46930", "Valencia"),
      to: person(a2 ?? "28001", "Madrid"),
      packages: [{ weight: 1, width: 20, height: 20, length: 20 }],
      content: "Cerámica artesanal",
      contentvalue: 20,
    }),
  });
  console.log(JSON.stringify(data, null, 2)?.slice(0, 1500));
} else {
  console.log("Comandos: tarifas, puntos, borrador");
}
