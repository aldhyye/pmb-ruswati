"use client";

import { PanelGalat } from "@/components/ui/PanelGalat";

export default function ErrorPortalPasien({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <PanelGalat
      error={error}
      reset={reset}
      pesan="Halaman belum bisa dimuat. Data Anda tidak berubah. Coba lagi sebentar."
    />
  );
}
