"use client";

import React, { useTransition } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";
import { nonaktifkanPasienAction, aktifkanPasienAction } from "@/app/bidan/pasien/actions";

interface DialogStatusPasienProps {
  type: "nonaktif" | "aktif" | null;
  onClose: () => void;
  patientId: string;
  patientNama: string;
}

export function DialogStatusPasien({
  type,
  onClose,
  patientId,
  patientNama,
}: DialogStatusPasienProps) {
  const [isPending, startTransition] = useTransition();

  const handleDeactivate = () => {
    startTransition(async () => {
      await nonaktifkanPasienAction(patientId);
      onClose();
    });
  };

  const handleActivate = () => {
    startTransition(async () => {
      await aktifkanPasienAction(patientId);
      onClose();
    });
  };

  if (type === "nonaktif") {
    return (
      <Dialog
        isOpen={true}
        onClose={onClose}
        title="Nonaktifkan Pasien?"
        description="Konfirmasi penonaktifan data rekam medis pasien"
      >
        <div className="space-y-4">
          <div className="p-3.5 rounded-lg bg-warning-bg border border-warning/30 flex items-start gap-2.5">
            <AlertTriangle size={18} className="text-warning shrink-0 mt-0.5" aria-hidden />
            <p className="text-xs text-ink leading-relaxed">
              Data pasien <span className="font-semibold">{patientNama}</span> dan seluruh riwayat rekam medis tidak akan dihapus, namun pasien tidak akan dapat menerima kunjungan baru sebelum diaktifkan kembali.
            </p>
          </div>

          <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              disabled={isPending}
              className="w-full sm:w-auto"
            >
              Batal
            </Button>
            <button
              type="button"
              onClick={handleDeactivate}
              disabled={isPending}
              className="w-full sm:w-auto min-h-12 px-5 text-sm font-semibold rounded-xl bg-danger text-white hover:bg-danger/90 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger disabled:opacity-50 cursor-pointer"
            >
              {isPending ? "Memproses…" : "Ya, Nonaktifkan"}
            </button>
          </div>
        </div>
      </Dialog>
    );
  }

  if (type === "aktif") {
    return (
      <Dialog
        isOpen={true}
        onClose={onClose}
        title="Aktifkan Kembali Pasien?"
        description="Konfirmasi pengaktifan kembali status rekam medis pasien"
      >
        <div className="space-y-4">
          <div className="p-3.5 rounded-lg bg-teal-50 border border-teal-200 flex items-start gap-2.5">
            <CheckCircle2 size={18} className="text-teal-700 shrink-0 mt-0.5" aria-hidden />
            <p className="text-xs text-ink leading-relaxed">
              Data pasien <span className="font-semibold">{patientNama}</span> akan kembali aktif dan dapat dicatatkan kunjungan baru.
            </p>
          </div>

          <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              disabled={isPending}
              className="w-full sm:w-auto"
            >
              Batal
            </Button>
            <button
              type="button"
              onClick={handleActivate}
              disabled={isPending}
              className="w-full sm:w-auto min-h-12 px-5 text-sm font-semibold rounded-xl bg-teal-700 text-white hover:bg-teal-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 disabled:opacity-50 cursor-pointer"
            >
              {isPending ? "Memproses…" : "Ya, Aktifkan Kembali"}
            </button>
          </div>
        </div>
      </Dialog>
    );
  }

  return null;
}
