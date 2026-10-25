"use client";

import React, { useState } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";
import { catatStokMasukAction } from "../../actions";
import { Loader2 } from "lucide-react";

interface DialogStokMasukProps {
  isOpen: boolean;
  onClose: () => void;
  medicineId: string;
  medicineNama: string;
  satuan: string;
  onSuccess?: () => void;
}

function StokMasukFormContent({
  medicineId,
  satuan,
  onClose,
  onSuccess,
}: {
  medicineId: string;
  satuan: string;
  onClose: () => void;
  onSuccess?: () => void;
}) {
  const [jumlah, setJumlah] = useState("");
  const [kedaluwarsa, setKedaluwarsa] = useState("");
  const [catatan, setCatatan] = useState("");
  const [isPending, setIsPending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsPending(true);
    setErrorMsg(null);

    const numJumlah = Number(jumlah);
    if (!numJumlah || numJumlah < 1) {
      setErrorMsg("Jumlah masuk minimal 1");
      setIsPending(false);
      return;
    }

    try {
      const res = await catatStokMasukAction({
        medicineId,
        jumlah: numJumlah,
        kedaluwarsa: kedaluwarsa || undefined,
        alasan: "PEMBELIAN",
        catatan: catatan || undefined,
      });

      if (!res.success) {
        setErrorMsg(res.error ?? "Gagal mencatat stok masuk");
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
    <form onSubmit={handleSubmit} className="space-y-4">
      {errorMsg && (
        <div
          role="alert"
          className="p-3 text-xs sm:text-sm bg-danger-bg text-danger border border-danger/30 rounded-sm"
        >
          {errorMsg}
        </div>
      )}

      <div>
        <label className="block text-xs sm:text-sm font-medium text-ink mb-1.5">
          Jumlah Masuk ({satuan}) <span className="text-danger">*</span>
        </label>
        <input
          type="number"
          min={1}
          required
          value={jumlah}
          onChange={(e) => setJumlah(e.target.value)}
          placeholder="Contoh: 100"
          className="w-full min-h-12 px-3 py-2 text-base text-ink bg-white border border-line rounded-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700 focus-visible:ring-offset-2 tabular-nums"
        />
      </div>

      <div>
        <label className="block text-xs sm:text-sm font-medium text-ink mb-1.5">
          Tanggal Kedaluwarsa (Opsional)
        </label>
        <input
          type="date"
          value={kedaluwarsa}
          onChange={(e) => setKedaluwarsa(e.target.value)}
          className="w-full min-h-12 px-3 py-2 text-base text-ink bg-white border border-line rounded-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700 focus-visible:ring-offset-2"
        />
        <p className="text-xs text-ink-2 mt-1">
          Batch yang sudah kedaluwarsa tidak dapat dicatat masuk.
        </p>
      </div>

      <div>
        <label className="block text-xs sm:text-sm font-medium text-ink mb-1.5">
          Catatan Tambahan
        </label>
        <input
          type="text"
          value={catatan}
          onChange={(e) => setCatatan(e.target.value)}
          placeholder="Mis. Faktur #1234 / Nama Supplier"
          className="w-full min-h-12 px-3 py-2 text-base text-ink bg-white border border-line rounded-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700 focus-visible:ring-offset-2"
        />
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
        <Button type="submit" disabled={isPending}>
          {isPending ? (
            <span className="flex items-center gap-2">
              <Loader2 size={16} className="animate-spin" />
              Menyimpan...
            </span>
          ) : (
            "Simpan Stok Masuk"
          )}
        </Button>
      </div>
    </form>
  );
}

export function DialogStokMasuk({
  isOpen,
  onClose,
  medicineId,
  medicineNama,
  satuan,
  onSuccess,
}: DialogStokMasukProps) {
  if (!isOpen) return null;

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Catat Stok Masuk"
      description={`Tambah stok masuk untuk ${medicineNama}`}
    >
      <StokMasukFormContent
        key={medicineId}
        medicineId={medicineId}
        satuan={satuan}
        onClose={onClose}
        onSuccess={onSuccess}
      />
    </Dialog>
  );
}
