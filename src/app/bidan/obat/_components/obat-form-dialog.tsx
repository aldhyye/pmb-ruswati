"use client";

import React, { useState } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";
import { createMedicineAction, updateMedicineAction } from "../actions";
import { Loader2 } from "lucide-react";
import { ObatConflictAlert } from "./obat-conflict-alert";

export interface ObatEditData {
  id: string;
  nama: string;
  satuan: string;
  batasMinimum: number;
}

interface ObatFormDialogProps {
  isOpen: boolean;
  onClose: () => void;
  editData?: ObatEditData | null;
  onSuccess?: () => void;
}

function ObatFormContent({
  editData,
  onClose,
  onSuccess,
}: {
  editData?: ObatEditData | null;
  onClose: () => void;
  onSuccess?: () => void;
}) {
  const isEdit = !!editData;

  const [nama, setNama] = useState(editData?.nama ?? "");
  const [satuan, setSatuan] = useState(editData?.satuan ?? "");
  const [batasMinimum, setBatasMinimum] = useState(
    editData ? String(editData.batasMinimum) : "10",
  );
  const [stokAwalJumlah, setStokAwalJumlah] = useState("");
  const [stokAwalKedaluwarsa, setStokAwalKedaluwarsa] = useState("");

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [conflictState, setConflictState] = useState<{
    conflict: "AKTIF" | "NONAKTIF";
    medicineId: string;
    nama: string;
  } | null>(null);
  const [isPending, setIsPending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setConflictState(null);
    setIsPending(true);

    try {
      if (isEdit && editData) {
        const res = await updateMedicineAction(editData.id, {
          nama,
          satuan,
          batasMinimum: Number(batasMinimum) || 0,
        });
        if (!res.success) {
          setErrorMsg(res.error ?? "Gagal memperbarui data obat");
          setIsPending(false);
          return;
        }
      } else {
        const res = await createMedicineAction({
          nama,
          satuan,
          batasMinimum: Number(batasMinimum) || 0,
          stokAwalJumlah: stokAwalJumlah ? Number(stokAwalJumlah) : undefined,
          stokAwalKedaluwarsa: stokAwalKedaluwarsa || undefined,
        });
        if (!res.success) {
          if (res.conflict && res.conflictMedicine) {
            setConflictState({
              conflict: res.conflict,
              medicineId: res.conflictMedicine.id,
              nama: res.conflictMedicine.nama,
            });
            setIsPending(false);
            return;
          }
          setErrorMsg(res.error ?? "Gagal menambahkan obat");
          setIsPending(false);
          return;
        }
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

      {conflictState && (
        <ObatConflictAlert conflictState={conflictState} onClose={onClose} />
      )}

      {/* Nama Obat */}
      <div>
        <label className="block text-xs sm:text-sm font-medium text-ink mb-1.5">
          Nama Obat <span className="text-danger">*</span>
        </label>
        <input
          type="text"
          required
          value={nama}
          onChange={(e) => setNama(e.target.value)}
          placeholder="Contoh: Paracetamol 500 mg"
          className="w-full min-h-12 px-3 py-2 text-base text-ink bg-white border border-line rounded-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700 focus-visible:ring-offset-2"
        />
      </div>

      {/* Satuan */}
      <div>
        <label className="block text-xs sm:text-sm font-medium text-ink mb-1.5">
          Satuan <span className="text-danger">*</span>
        </label>
        <input
          type="text"
          required
          maxLength={20}
          value={satuan}
          onChange={(e) => setSatuan(e.target.value)}
          placeholder="Contoh: tablet, botol, ampul, tube"
          className="w-full min-h-12 px-3 py-2 text-base text-ink bg-white border border-line rounded-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700 focus-visible:ring-offset-2"
        />
        <p className="text-xs text-ink-2 mt-1">
          Maksimal 20 karakter.
        </p>
      </div>

      {/* Batas Minimum */}
      <div>
        <label className="block text-xs sm:text-sm font-medium text-ink mb-1.5">
          Batas Minimum Stok <span className="text-danger">*</span>
        </label>
        <input
          type="number"
          min={0}
          required
          value={batasMinimum}
          onChange={(e) => setBatasMinimum(e.target.value)}
          className="w-full min-h-12 px-3 py-2 text-base text-ink bg-white border border-line rounded-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700 focus-visible:ring-offset-2 tabular-nums"
        />
        <p className="text-xs text-ink-2 mt-1">
          Status &quot;Menipis&quot; akan aktif bila stok tersedia &le; batas minimum ini.
        </p>
      </div>

      {/* Bagian Stok Awal (Hanya untuk Tambah Obat) */}
      {!isEdit && (
        <div className="pt-2 border-t border-line space-y-3">
          <p className="text-xs font-semibold text-ink uppercase tracking-wider">
            Stok Awal (Opsional)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-ink mb-1">
                Jumlah Awal
              </label>
              <input
                type="number"
                min={0}
                value={stokAwalJumlah}
                onChange={(e) => setStokAwalJumlah(e.target.value)}
                placeholder="0"
                className="w-full min-h-12 px-3 py-2 text-base text-ink bg-white border border-line rounded-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700 focus-visible:ring-offset-2 tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink mb-1">
                Kedaluwarsa
              </label>
              <input
                type="date"
                value={stokAwalKedaluwarsa}
                onChange={(e) => setStokAwalKedaluwarsa(e.target.value)}
                className="w-full min-h-12 px-3 py-2 text-base text-ink bg-white border border-line rounded-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700 focus-visible:ring-offset-2"
              />
            </div>
          </div>
        </div>
      )}

      {/* Tombol Aksi */}
      <div className="flex items-center justify-end gap-3 pt-4 border-t border-line">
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
          ) : isEdit ? (
            "Simpan Perubahan"
          ) : (
            "Tambah Obat"
          )}
        </Button>
      </div>
    </form>
  );
}

export function ObatFormDialog({
  isOpen,
  onClose,
  editData,
  onSuccess,
}: ObatFormDialogProps) {
  if (!isOpen) return null;

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={editData ? "Ubah Data Obat" : "Tambah Obat Baru"}
      description={
        editData
          ? "Perbarui nama, satuan, atau batas minimum stok obat."
          : "Daftarkan obat baru ke sistem inventaris."
      }
    >
      <ObatFormContent
        key={editData?.id ?? "new-medicine"}
        editData={editData}
        onClose={onClose}
        onSuccess={onSuccess}
      />
    </Dialog>
  );
}
