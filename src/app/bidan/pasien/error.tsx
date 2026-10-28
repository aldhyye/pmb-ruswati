"use client";

import { PanelGalat } from "@/components/ui/PanelGalat";

export default function ErrorDaftarPasien({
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
      pesan="Daftar pasien belum bisa dimuat. Data tidak berubah."
    />
  );
}
