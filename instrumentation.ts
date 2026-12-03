/**
 * Al arrancar el servidor de Next.js. En local («npm run dev») escucha los cambios del Studio y
 * avisa a /api/revalidate, igual que hace el webhook de Sanity en la web publicada (que no puede
 * llegar a localhost). Así lo que se publica en el Studio se ve en la web al recargar.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NODE_ENV !== "development") return;
  const { listenToStudio } = await import("@/lib/sanity/dev-listener");
  listenToStudio();
}
