import type { Metadata } from "next";
import { Suspense } from "react";
import { HideScrollbar } from "@/components/HideScrollbar";
import { HomeContent } from "@/components/HomeView";

// Prueba para Claudia: la home con las fotos más grandes. No se indexa (no está en el sitemap).
export const metadata: Metadata = { title: "Home 2", robots: { index: false, follow: false } };

/** «Home 2»: igual que la home, con las fotos más grandes (HomeGallery `large`, globals.css). */
export default function Home2Page() {
  return (
    <>
      <HideScrollbar />
      <Suspense fallback={<div className="min-h-svh" />}>
        <HomeContent large />
      </Suspense>
    </>
  );
}
