"use client";

/**
 * Studio de Sanity: el panel donde Claudia gestiona la tienda (productos, pedidos, páginas y
 * ajustes). Se entra con su cuenta de Sanity (Google o correo).
 */
import { NextStudio } from "next-sanity/studio";
import config from "@/sanity.config";

export default function StudioPage() {
  return <NextStudio config={config} />;
}
