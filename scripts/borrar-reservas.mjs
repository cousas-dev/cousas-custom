// Borra todas las reservas de pagos a medias (piezas apartadas). Útil tras hacer pruebas: las
// reservas duran 31 minutos aunque se reinicie el servidor, porque se guardan en Sanity.
// Uso, desde cousas-custom:  npx sanity exec scripts/borrar-reservas.mjs --with-user-token
import { getCliClient } from "sanity/cli";

const client = getCliClient({ apiVersion: "2025-10-01" });
const n = await client.fetch(`count(*[_type == "reservation"])`);
if (n) await client.delete({ query: `*[_type == "reservation"]` });
console.log(n ? `Borradas ${n} reservas.` : "No había reservas.");
