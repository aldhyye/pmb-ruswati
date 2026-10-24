"use client";

import { useState } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";
import { toggleMedicineActiveAction } from "../actions";
import { AlertTriangle, Loader2 } from "lucide-react";

interface ObatDeactivateDialogProps {
  isOpen: boolean;
  onClose: () => void;
  medicine: {
    id: string;
    nama: string;
  } | null;
  onSuccess?: () => void;
}

export function ObatDeactivateDialog({
  isOpen,
  onClose,
  medicine,
  onSuccess,
}: ObatDeactivateDialogProps) {
  const [isPending, setIsPending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!medicine) return null;

  const handleDeactivate = async () => {
    setIsPending(true);
    setErrorMsg(null);

    try {
      const res = await toggleMedicineActiveAction(medicine.id, false);
      if (!res.success) {
        setErrorMsg("Gagal menonaktifkan obat");
        setIsPending(false);
        return;
      }
      setIsPending(false);
      onClose();
      onSuccess?.();
    } catch {
      setErrorMsg("Terjadi kesalahan jaringan atau server");
      setIsPending(false);
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Nonaktifkan Obat"
    >
      <div className="space-y-4">
        {errorMsg && (
          <div
            role="alert"
            className="p-3 text-xs sm:text-sm bg-danger-bg text-danger border border-danger/30 rounded-sm"
          >
            {errorMsg}
          </div>
        )}

        <div className="flex items-start gap-3 p-3 bg-warning-bg/40 border border-warning/30 rounded-md">
          <AlertTriangle size={20} className="text-warning shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-ink leading-relaxed">
            Apakah Anda yakin ingin menonaktifkan obat{" "}
            <span className="font-semibold text-ink">{medicine.nama}</span>?
            <p className="mt-1 text-ink-2">
              Obat yang dinonaktifkan tidak akan lagi muncul dalam pilihan obat pada
              Pemeriksaan Umum. Riwayat rekam medis dan pergerakan stok sebelumnya tetap
              tersimpan aman.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-line">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            disabled={isPending}
          >
            Batal
          </Button>
          <Button
            type="button"
            variant="primary"
            className="!bg-danger !text-white hover:!bg-danger/90 border-transparent"
            onClick={handleDeactivate}
            disabled={isPending}
          >
            {isPending ? (
              <span className="flex items-center gap-2">
                <Loader2 size={16} className="animate-spin" />
                Menonaktifkan...
              </span>
            ) : (
              "Ya, Nonaktifkan"
            )}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
