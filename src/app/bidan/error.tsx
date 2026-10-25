"use client";

import { useEffect } from "react";
import { AlertCircle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import {
  adalahGalatKoneksiDb,
  PESAN_GALAT_KONEKSI_DB,
  catatGalatTanpaDataPasien,
} from "@/lib/galat-db";

export default function BidanGlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const isKoneksiDb = adalahGalatKoneksiDb(error);

  useEffect(() => {
    // Catat hanya kode galat ke konsol tanpa data pasien
    catatGalatTanpaDataPasien(error);
  }, [error]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-lg mx-auto min-h-[60vh] flex items-center justify-center">
      <div className="bg-card border border-danger/30 rounded-lg p-6 sm:p-8 text-center space-y-4 w-full">
        <div className="w-12 h-12 rounded-full bg-danger-bg text-danger flex items-center justify-center mx-auto">
          <AlertCircle size={24} aria-hidden />
        </div>

        <div className="space-y-1">
          <h2 className="text-base font-semibold text-ink">
            {isKoneksiDb ? "Kendala Koneksi Database" : "Terjadi Kesalahan"}
          </h2>
          <p className="text-xs sm:text-sm text-ink-2">
            {isKoneksiDb
              ? PESAN_GALAT_KONEKSI_DB
              : "Halaman belum dapat ditampilkan. Silakan coba memuat ulang data."}
          </p>
        </div>

        <div className="pt-2 flex justify-center">
          <Button
            type="button"
            variant="secondary"
            onClick={() => reset()}
            className="flex items-center gap-2"
          >
            <RotateCcw size={16} aria-hidden />
            <span>Coba lagi</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
