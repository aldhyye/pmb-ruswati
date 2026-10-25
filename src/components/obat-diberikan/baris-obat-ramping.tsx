"use client";

import { Pencil, Trash2, AlertCircle } from "lucide-react";
import type { ActiveMedicineOption, PrescribedMedicineItem } from "./types";

interface BarisObatRampingProps {
  index: number;
  item: PrescribedMedicineItem;
  activeMedicines: ActiveMedicineOption[];
  duplicateError?: string;
  stockWarning?: string;
  onEdit: (index: number) => void;
  onRemove: (index: number) => void;
}

export function BarisObatRamping({
  index,
  item,
  activeMedicines,
  duplicateError,
  stockWarning,
  onEdit,
  onRemove,
}: BarisObatRampingProps) {
  const isFromStock = Boolean(item.medicineId && item.medicineId.trim());
  const selectedMed = activeMedicines.find((m) => m.id === item.medicineId);
  const satuan = selectedMed?.satuan || "";
  const jumlahDisplay = item.jumlahKeluar
    ? `${item.jumlahKeluar} ${satuan}`.trim()
    : item.jumlah || "-";

  return (
    <div className="border-b border-line last:border-b-0 py-2.5 px-3 min-h-12 flex flex-col justify-center transition-colors hover:bg-sunken/30">
      {/* Tampilan Desktop (>= 768px): Satu Baris Ramping */}
      <div className="hidden md:flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-wrap flex-1 min-w-0">
          <span className="font-semibold text-sm text-ink truncate">
            {item.namaObat}
          </span>
          <span className="text-sm text-ink-2 tabular-nums">
            {jumlahDisplay}
          </span>
          {item.aturanPakai && (
            <span className="text-xs text-ink-2 italic font-normal">
              ({item.aturanPakai})
            </span>
          )}
          {!isFromStock && (
            <span className="text-[11px] px-2 py-0.5 rounded bg-sunken text-ink-2 border border-line font-medium shrink-0">
              tidak mengurangi stok
            </span>
          )}
          {duplicateError && (
            <span className="text-xs text-danger font-medium shrink-0">
              {duplicateError}
            </span>
          )}
          {stockWarning && !duplicateError && (
            <span className="text-xs text-warning font-medium shrink-0">
              {stockWarning}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onEdit(index)}
            aria-label={`Ubah ${item.namaObat}`}
            className="p-2 text-ink-2 hover:text-ink min-h-12 min-w-12 rounded-lg hover:bg-sunken flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
          >
            <Pencil size={15} aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => onRemove(index)}
            aria-label={`Hapus ${item.namaObat}`}
            className="p-2 text-ink-2 hover:text-danger min-h-12 min-w-12 rounded-lg hover:bg-danger-bg flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger"
          >
            <Trash2 size={15} aria-hidden />
          </button>
        </div>
      </div>

      {/* Tampilan Mobile (< 768px): Daftar Baris Dua Tingkat */}
      <div className="md:hidden space-y-1 py-1">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap min-w-0">
            <span className="font-semibold text-sm text-ink truncate">
              {item.namaObat}
            </span>
            {!isFromStock && (
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-sunken text-ink-2 border border-line font-medium shrink-0">
                tidak mengurangi stok
              </span>
            )}
          </div>

          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => onEdit(index)}
              aria-label={`Ubah ${item.namaObat}`}
              className="p-2 text-ink-2 hover:text-ink min-h-12 min-w-12 rounded-lg flex items-center justify-center"
            >
              <Pencil size={15} aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => onRemove(index)}
              aria-label={`Hapus ${item.namaObat}`}
              className="p-2 text-ink-2 hover:text-danger min-h-12 min-w-12 rounded-lg flex items-center justify-center"
            >
              <Trash2 size={15} aria-hidden />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-ink-2">
          <span className="tabular-nums font-medium text-ink">
            {jumlahDisplay}
          </span>
          {item.aturanPakai && (
            <>
              <span className="text-line-strong">•</span>
              <span className="truncate">{item.aturanPakai}</span>
            </>
          )}
        </div>

        {(duplicateError || stockWarning) && (
          <div className="flex items-center gap-1.5 text-xs text-danger pt-1">
            <AlertCircle size={14} className="shrink-0" />
            <span>{duplicateError || stockWarning}</span>
          </div>
        )}
      </div>
    </div>
  );
}
