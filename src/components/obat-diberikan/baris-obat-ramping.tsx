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

  // Satuan & Jumlah display terpisah untuk kolom tabel
  let displaySatuan = "";
  let displayJumlah = "";

  if (isFromStock) {
    displaySatuan = selectedMed?.satuan || item.satuan || "";
    displayJumlah = item.jumlahKeluar ? String(item.jumlahKeluar) : item.jumlah?.split(/\s+/)[0] || "-";
  } else {
    displaySatuan = item.satuan || "";
    if (!displaySatuan && item.jumlah) {
      const parts = item.jumlah.trim().split(/\s+/);
      if (parts.length > 1) {
        displayJumlah = parts.slice(0, -1).join(" ");
        displaySatuan = parts[parts.length - 1];
      } else {
        displayJumlah = item.jumlah;
      }
    } else {
      displayJumlah = item.jumlah?.replace(new RegExp(`\\s*${displaySatuan}$`), "").trim() || item.jumlah || "-";
    }
  }

  const combinedDisplay = item.jumlah || `${displayJumlah} ${displaySatuan}`.trim();

  return (
    <div className="border-b border-line last:border-b-0">
      {/* 1. Baris Desktop (>= 720px): Grid Satu Baris 52px */}
      <div className="daftar-baris-desktop grid-obat-diberikan h-[52px] min-h-[52px] hover:bg-sunken/40 transition-colors">
        {/* Kolom 1: Nama Obat */}
        <div className="flex items-center gap-2 min-w-0 pr-1">
          <span className="font-semibold text-sm text-ink truncate">
            {item.namaObat}
          </span>
          {!isFromStock && (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-sunken text-ink-2 border border-line font-medium shrink-0">
              tidak mengurangi stok
            </span>
          )}
          {duplicateError && (
            <span className="text-xs text-danger font-medium shrink-0 ml-1">
              {duplicateError}
            </span>
          )}
          {stockWarning && !duplicateError && (
            <span className="text-xs text-warning font-medium shrink-0 ml-1">
              {stockWarning}
            </span>
          )}
        </div>

        {/* Kolom 2: Jumlah (Rata Kanan Angka Tabular) */}
        <div className="text-sm font-medium text-ink tabular-nums text-right pr-2">
          {displayJumlah}
        </div>

        {/* Kolom 3: Satuan (Teks Biasa) */}
        <div className="text-sm text-ink-2 truncate">
          {displaySatuan || "-"}
        </div>

        {/* Kolom 4: Aturan Pakai (Membungkus Maks 2 Baris) */}
        <div className="text-xs text-ink-2 line-clamp-2">
          {item.aturanPakai || "-"}
        </div>

        {/* Kolom 5: Aksi (Ikon 36px dengan Tooltip & Aria-Label) */}
        <div className="flex items-center justify-center gap-1">
          <button
            type="button"
            onClick={() => onEdit(index)}
            aria-label={`Ubah ${item.namaObat}`}
            title="Ubah obat"
            className="w-9 h-9 min-w-9 min-h-9 p-2 text-ink-2 hover:text-ink rounded-lg hover:bg-sunken flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
          >
            <Pencil size={15} aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => onRemove(index)}
            aria-label={`Hapus ${item.namaObat}`}
            title="Hapus obat"
            className="w-9 h-9 min-w-9 min-h-9 p-2 text-ink-2 hover:text-danger rounded-lg hover:bg-danger-bg flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger"
          >
            <Trash2 size={15} aria-hidden />
          </button>
        </div>
      </div>

      {/* 2. Baris Dua Tingkat (< 720px Container Query) */}
      <div className="daftar-baris-compact px-4 py-2.5 space-y-1 hover:bg-sunken/40 transition-colors">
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

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onEdit(index)}
              aria-label={`Ubah ${item.namaObat}`}
              title="Ubah obat"
              className="w-9 h-9 min-w-9 min-h-9 p-2 text-ink-2 hover:text-ink rounded-lg hover:bg-sunken flex items-center justify-center"
            >
              <Pencil size={15} aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => onRemove(index)}
              aria-label={`Hapus ${item.namaObat}`}
              title="Hapus obat"
              className="w-9 h-9 min-w-9 min-h-9 p-2 text-ink-2 hover:text-danger rounded-lg hover:bg-danger-bg flex items-center justify-center"
            >
              <Trash2 size={15} aria-hidden />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-ink-2">
          <span className="tabular-nums font-medium text-ink">
            {combinedDisplay}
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
