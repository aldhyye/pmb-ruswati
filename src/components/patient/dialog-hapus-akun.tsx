"use client";

import React, { useState, useTransition } from "react";
import { AlertTriangle, Loader2, Trash2 } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";
import { hapusAkunPasienAction } from "@/app/bidan/akun-pasien/actions";

const KATA_KONFIRMASI_HAPUS_AKUN = "HAPUS";

interface DialogHapusAkunProps {
  isOpen: boolean;
  onClose: () => void;
  patientId: string;
  patientNama: string;
  emailTersamarkan: string;
  totalPasienTertaut: number;
}

export function DialogHapusAkun({
  isOpen,
  onClose,
  patientId,
  patientNama,
  emailTersamarkan,
  totalPasienTertaut,
}: DialogHapusAkunProps) {
  const [konfirmasi, setKonfirmasi] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const pasienLainCount = Math.max(0, totalPasienTertaut - 1);
  const isConfirmed = konfirmasi.trim() === KATA_KONFIRMASI_HAPUS_AKUN;

  const handleClose = () => {
    if (isPending) return;
    setKonfirmasi("");
    setErrorMessage(null);
    onClose();
  };

  const handleHapus = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isConfirmed || isPending) return;

    setErrorMessage(null);
    startTransition(async () => {
      const res = await hapusAkunPasienAction({
        patientId,
        konfirmasi: konfirmasi.trim(),
      });
      if (res.success) {
        setKonfirmasi("");
        onClose();
      } else {
        setErrorMessage(res.error || "Gagal menghapus akun login pasien.");
      }
    });
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={handleClose}
      title="Hapus Akun Login Pasien?"
      description={`Penghapusan akun portal (${emailTersamarkan}) yang tertaut pada pasien ${patientNama}`}
    >
      <form onSubmit={handleHapus} className="space-y-4">
        {errorMessage && (
          <div
            role="alert"
            className="p-3 rounded-lg bg-danger-bg border border-danger/30 text-danger text-xs"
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
              Akun login ini saat ini tertaut ke{" "}
              <span className="font-semibold text-ink tabular-nums">
                {totalPasienTertaut} pasien
              </span>
              {pasienLainCount > 0
                ? ` (${patientNama} dan ${pasienLainCount} pasien lain dalam akun keluarga yang sama)`
                : ` (${patientNama})`}
              . Menghapus akun login akan melepas tautan seluruh pasien tersebut
              dan menghapus akses masuk portal secara permanen.
            </p>
            <p className="font-semibold text-ink">
              Data pasien dan seluruh riwayat rekam medis TIDAK ikut terhapus.
            </p>
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="konfirmasi-hapus-akun"
            className="block text-xs font-semibold text-ink"
          >
            Ketik{" "}
            <span className="font-semibold text-danger">
              {KATA_KONFIRMASI_HAPUS_AKUN}
            </span>{" "}
            untuk mengonfirmasi
          </label>
          <input
            id="konfirmasi-hapus-akun"
            name="konfirmasi"
            type="text"
            value={konfirmasi}
            onChange={(e) => setKonfirmasi(e.target.value)}
            placeholder={KATA_KONFIRMASI_HAPUS_AKUN}
            autoComplete="off"
            disabled={isPending}
            className="w-full min-h-12 px-3.5 text-base rounded-lg border border-line bg-card text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
          />
        </div>

        <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="secondary"
            onClick={handleClose}
            disabled={isPending}
            className="w-full sm:w-auto"
          >
            Batal
          </Button>
          <button
            type="submit"
            disabled={!isConfirmed || isPending}
            className="w-full sm:w-auto min-h-12 px-5 text-sm font-semibold rounded-xl bg-danger text-white hover:bg-danger/90 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger disabled:opacity-40 disabled:pointer-events-none flex items-center justify-center gap-2 cursor-pointer"
          >
            {isPending ? (
              <>
                <Loader2 size={16} className="animate-spin" aria-hidden />
                <span>Menghapus…</span>
              </>
            ) : (
              <>
                <Trash2 size={16} aria-hidden />
                <span>Ya, Hapus Akun Login</span>
              </>
            )}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

