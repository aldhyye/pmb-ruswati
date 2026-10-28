"use client";

import { PanelGalat } from "@/components/ui/PanelGalat";

export default function ObatError({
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
      judul="Gagal Memuat Inventaris Obat"
      pesan="Terjadi kendala saat mengambil data persediaan obat dari server."
    />
  );
}
