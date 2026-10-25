"use client";

import React, { useTransition, useState } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";
import { lepasTautanAkunAction } from "@/app/bidan/akun-pasien/actions";

interface DialogLepasTautanProps {
  isOpen: boolean;
  onClose: () => void;
  patientId: string;
  patientNama: string;
}

export function DialogLepasTautan({
  isOpen,
  onClose,
  patientId,
  patientNama,
}: DialogLepasTautanProps) {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleLepas = () => {
    setErrorMessage(null);
    startTransition(async () => {
      const res = await lepasTautanAkunAction(patientId);
      if (res.success) {
        onClose();
      } else {
        setErrorMessage(res.error || "Gagal melepaskan tautan akun.");
      }
    });
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Lepas Tautan Akun?"
      description={`Konfirmasi pelepasan tautan akun pengguna dari pasien ${patientNama}`}
    >
      <div className="space-y-4">
        {errorMessage && (
          <div
            role="alert"
            className="p-3 rounded-lg bg-danger-bg border border-danger/30 text-danger text-xs"
          >
            {errorMessage}
          </div>
        )}

        <div className="p-3.5 rounded-lg bg-warning-bg border border-warning/30 flex items-start gap-2.5">
          <AlertTriangle size={18} className="text-warning shrink-0 mt-0.5" aria-hidden />
          <div className="text-xs text-ink space-y-1.5 leading-relaxed">
            <p>
              Akun pengguna tidak akan dapat lagi mengakses portal pasien untuk melihat riwayat janji temu dan catatan rekam medis pasien ini.
            </p>
            <p className="font-semibold text-ink">
              Data pasien dan seluruh rekam medis klinik tetap aman dan tidak akan terhapus.
            </p>
          </div>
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
            onClick={handleLepas}
            disabled={isPending}
            className="w-full sm:w-auto min-h-12 px-5 text-sm font-semibold rounded-xl bg-danger text-white hover:bg-danger/90 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {isPending ? (
              <>
                <Loader2 size={16} className="animate-spin" aria-hidden />
                <span>Memproses…</span>
              </>
            ) : (
              <span>Ya, Lepas Tautan</span>
            )}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
