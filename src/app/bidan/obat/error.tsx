"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { AlertCircle } from "lucide-react";

export default function ObatError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Error tracking without logging sensitive data
  }, [error]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-xl mx-auto my-12 text-center space-y-4">
      <div className="w-12 h-12 rounded-full bg-danger-bg text-danger mx-auto flex items-center justify-center">
        <AlertCircle size={24} />
      </div>
      <h2 className="text-lg font-semibold text-ink">
        Gagal Memuat Inventaris Obat
      </h2>
      <p className="text-sm text-ink-2">
        Terjadi kendala saat mengambil data persediaan obat dari server.
      </p>
      <div>
        <Button type="button" onClick={() => reset()}>
          Coba Lagi
        </Button>
      </div>
    </div>
  );
}
