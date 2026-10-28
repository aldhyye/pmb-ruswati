"use client";

import { Pencil, Trash2, AlertCircle } from "lucide-react";
import type { ActiveMedicineOption, PrescribedMedicineItem } from "./types";

interface BarisObatRampingProps {
  index: number;
  item: PrescribedMedicineItem;
  activeMedicines: ActiveMedicineOption[];
  duplicateError?: string;
  stockWarning?: string;
  itemErrors?: string[];
  onEdit: (index: number) => void;
  onRemove: (index: number) => void;
}

export function BarisObatRamping({
  index,
  item,
  activeMedicines,
  duplicateError,
  stockWarning,
  itemErrors,
  onEdit,
  onRemove,
}: BarisObatRampingProps) {
  const selectedMed = activeMedicines.find((m) => m.id === item.medicineId);

  let keteranganStok = "Tidak mengurangi stok";
  if (item.medicineId) {
    const satuanStok = item.satuanStok || selectedMed?.satuan || "";
    if (item.jumlahKeluar !== undefined && item.jumlahKeluar !== null) {
      if (item.jumlahKeluar > 0) {
        keteranganStok = `Stok -${item.jumlahKeluar} ${satuanStok}`.trim();
      } else {
        keteranganStok = "Tidak mengurangi stok";
      }
    } else {
      keteranganStok = `Stok -${item.jumlah?.split(/\s+/)[0] || 1} ${satuanStok}`.trim();
    }
  }

  return (
    <div
      id={`baris-obat-${index}`}
      tabIndex={-1}
      className="min-h-14 py-2 px-1 border-b border-line last:border-b-0 flex flex-col justify-center gap-0.5 focus:outline-none focus:ring-1 focus:ring-teal-700 rounded"
    >
      {/* Baris 1: Nama obat tebal di kiri, jumlah di kanan, tombol aksi di ujung kanan */}
      <div className="flex items-center justify-between gap-3">
        <span className="font-semibold text-sm text-ink truncate">
          {item.namaObat}
        </span>
        <div className="flex items-center gap-2.5 shrink-0">
          <span className="text-sm font-semibold tabular-nums text-ink">
            {item.satuan && !item.jumlah.endsWith(item.satuan)
              ? `${item.jumlah} ${item.satuan}`
              : item.jumlah}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onEdit(index)}
              aria-label={`Ubah ${item.namaObat}`}
              title="Ubah obat"
              className="w-9 h-9 min-w-9 min-h-11 p-2 text-ink-2 hover:text-ink rounded-lg hover:bg-sunken flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
            >
              <Pencil size={15} aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => onRemove(index)}
              aria-label={`Hapus ${item.namaObat}`}
              title="Hapus obat"
              className="w-9 h-9 min-w-9 min-h-11 p-2 text-ink-2 hover:text-danger rounded-lg hover:bg-danger-bg flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger"
            >
              <Trash2 size={15} aria-hidden />
            </button>
          </div>
        </div>
      </div>

      {/* Baris 2: Teks 14px ink-2 berisi aturan pakai dan keterangan stok */}
      <div className="text-sm text-ink-2 flex items-center gap-2 flex-wrap">
        {item.aturanPakai && <span>{item.aturanPakai}</span>}
        {item.aturanPakai && <span className="text-line-strong">•</span>}
        <span>{keteranganStok}</span>
        {duplicateError && (
          <span className="text-xs text-danger font-medium ml-1">
            {duplicateError}
          </span>
        )}
        {stockWarning && !duplicateError && (
          <span className="text-xs text-warning font-medium ml-1">
            {stockWarning}
          </span>
        )}
      </div>

      {itemErrors && itemErrors.length > 0 && (
        <div role="alert" className="text-xs text-danger font-medium flex items-center gap-1.5 pt-0.5">
          <AlertCircle size={13} aria-hidden />
          <span>{itemErrors.join(". ")}</span>
        </div>
      )}
    </div>
  );
}
