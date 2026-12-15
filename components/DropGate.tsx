import { connection } from "next/server";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin/session";
import { getHome, isDropClosing } from "@/lib/content";

/**
 * Tienda cerrada por un drop: mientras el drop está activo y no ha llegado su fecha (Studio →
 * Páginas → Home), las páginas de la tienda llevan a la home. Se comprueba en cada
 * visita (connection), así se abre sola en cuanto llega la hora. Va dentro de <Suspense>.
 * Con la sesión del panel abierta (/admin, en el mismo navegador) no redirige: así se pueden ver la
 * tienda y las fichas antes de que abra (el carrito y el pago siguen cerrados).
 */
export async function DropGate() {
  await connection();
  const { drop } = await getHome().catch(() => ({ drop: null }));
  if (drop && isDropClosing(drop) && !(await isAdmin().catch(() => false))) redirect("/");
  return null;
}
