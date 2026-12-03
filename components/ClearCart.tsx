"use client";

import { useEffect } from "react";
import { clearCart } from "@/lib/cart-store";

/** Vacía el carrito del navegador (en «Gracias», después de pagar). No pinta nada. */
export function ClearCart() {
  useEffect(() => clearCart(), []);
  return null;
}
