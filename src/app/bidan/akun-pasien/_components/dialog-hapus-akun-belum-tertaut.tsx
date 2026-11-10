"use client";

import React, { useState, useTransition } from "react";
import { AlertTriangle, Loader2, Trash2 } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";
import { hapusAkunBelumTertautAction } from "../actions";
import type { AkunBelumTertautItem } from "@/lib/queries/akun-pasien";

interface DialogHapusAkunBelumTertautProps {
  isOpen: boolean;
  onClose: () => void;
  akun: AkunBelumTertautItem | null;
}

export function DialogHapusAkunBelumTertaut({
  isOpen,
  onClose,
  akun,
}: DialogHapusAkunBelumTertautProps) {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (!akun) return null;

  const handleClose = () => {
    if (isPending) return;
    setErrorMessage(null);
    onClose();
  };

  const handleHapus = (e: React.FormEvent) => {
    e.preventDefault();
    if (isPending) return;

    setErrorMessage(null);
    startTransition(async () => {
      const res = await hapusAkunBelumTertautAction(akun.id);
      if (res.success) {
        setErrorMessage(null);
        onClose();
      } else {
        setErrorMessage(res.error || "Gagal menghapus akun pengguna.");
      }
    });
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={handleClose}
      title="Hapus Akun Belum Tertaut?"
      description={`Penghapusan akun portal untuk email ${akun.email}`}
    >
      <form onSubmit={handleHapus} className="space-y-4">
        {errorMessage && (
          <div
            role="alert"
            className="p-3 rounded-lg bg-danger-bg border border-danger/30 text-danger text-xs font-medium"
          >
            {errorMessage}
          </div>
        )}

        <div className="p-3.5 rounded-lg bg-danger-bg border border-danger/30 flex items-start gap-2.5">
          <AlertTriangle
            size={18}
            className="text-danger shrink-0 mt-0.5"
            aria-hidden
          />
          <div className="text-xs text-ink space-y-1.5 leading-relaxed">
            <p>
              Akun <strong className="font-semibold text-ink">{akun.email}</strong> akan
              dihapus dari sistem. Pengguna tidak akan dapat masuk atau menggunakan akun ini lagi.
            </p>
            <p className="font-semibold text-danger">
              Tindakan ini permanen dan tidak dapat dibatalkan.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-line">
          <Button
            type="button"
            variant="ghost"
            onClick={handleClose}
            disabled={isPending}
            className="min-h-11 px-4 text-xs"
          >
            Batal
          </Button>

          <button
            type="submit"
            disabled={isPending}
            className="min-h-12 px-5 text-sm font-semibold rounded-xl bg-danger text-white hover:bg-danger/90 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger disabled:opacity-40 disabled:pointer-events-none flex items-center justify-center gap-2 cursor-pointer"
          >
            {isPending ? (
              <>
                <Loader2 size={16} className="animate-spin" aria-hidden />
                <span>Menghapus...</span>
              </>
            ) : (
              <>
                <Trash2 size={16} aria-hidden />
                <span>Hapus Akun</span>
              </>
            )}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

