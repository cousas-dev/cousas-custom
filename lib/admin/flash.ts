import { cookies } from "next/headers";

/**
 * Avisos del panel después de una acción («Marcado como enviado», «3 pedidos eliminados»…), sin
 * ponerlos en la dirección (?ok=…): al recargar la página no vuelven a salir. La acción guarda el
 * aviso en una cookie de un minuto; la página lo enseña y components/admin/Flash.tsx la borra.
 */
import { FLASH_COOKIE, type Flash } from "./flash-cookie";

export type { Flash };

export async function setFlash(text: string, error = false) {
  (await cookies()).set(FLASH_COOKIE, JSON.stringify({ text, error } satisfies Flash), {
    path: "/admin",
    maxAge: 60,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
}

export async function readFlash(): Promise<Flash | null> {
  const raw = (await cookies()).get(FLASH_COOKIE)?.value;
  if (!raw) return null;
  try {
    const f = JSON.parse(raw) as Flash;
    return typeof f.text === "string" ? { text: f.text.slice(0, 300), error: !!f.error } : null;
  } catch {
    return null;
  }
}
