"use client";

import { PanelGalat } from "@/components/ui/PanelGalat";

export default function ErrorAncPage({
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
      judul="Gagal Memuat Formulir Pemeriksaan"
      pesan="Terjadi kendala saat memuat formulir. Draf data yang telah Anda ketik tetap aman tersimpan di perangkat ini."
    />
  );
}
