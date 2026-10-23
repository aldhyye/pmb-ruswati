"use client";

import { useState, useTransition, useRef } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";
import { nonaktifkanPasienAction } from "@/app/bidan/pasien/actions";
import { UserX, AlertTriangle } from "lucide-react";

interface DeactivatePatientButtonProps {
  patientId: string;
  patientNama: string;
}

export function DeactivatePatientButton({
  patientId,
  patientNama,
}: DeactivatePatientButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const triggerRef = useRef<HTMLButtonElement>(null);

  const handleDeactivate = () => {
    startTransition(async () => {
      await nonaktifkanPasienAction(patientId);
    });
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        id="nonaktifkan-pasien-btn"
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-2 min-h-12 px-4 text-xs sm:text-sm font-medium rounded-md border border-line text-danger hover:bg-danger-bg transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700 cursor-pointer"
      >
        <UserX size={16} aria-hidden />
        <span>Nonaktifkan pasien</span>
      </button>

      <Dialog
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title="Nonaktifkan Pasien?"
        description="Konfirmasi penonaktifan data rekam medis pasien"
        triggerRef={triggerRef}
      >
        <div className="space-y-4">
          <div className="p-3.5 rounded-sm bg-warning-bg border border-warning/30 flex items-start gap-2.5">
            <AlertTriangle size={18} className="text-warning shrink-0 mt-0.5" aria-hidden />
            <p className="text-xs text-ink leading-relaxed">
              Data pasien <span className="font-semibold">{patientNama}</span> dan seluruh riwayat rekam medis tidak akan dihapus, namun pasien tidak akan tampil di daftar pasien aktif.
            </p>
          </div>

          <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsOpen(false)}
              disabled={isPending}
              className="w-full sm:w-auto"
            >
              Batal
            </Button>
            <button
              type="button"
              onClick={handleDeactivate}
              disabled={isPending}
              className="w-full sm:w-auto min-h-12 px-5 text-sm font-semibold rounded-md bg-danger text-white hover:bg-danger/90 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger disabled:opacity-50 cursor-pointer"
            >
              {isPending ? "Memproses…" : "Ya, Nonaktifkan"}
            </button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
