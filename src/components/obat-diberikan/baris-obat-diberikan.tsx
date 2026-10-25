"use client";

import { useEffect, useRef } from "react";
import { Trash2, AlertCircle } from "lucide-react";
import { PemilihObat } from "./pemilih-obat";
import type { ActiveMedicineOption, PrescribedMedicineItem } from "./types";

interface BarisObatDiberikanProps {
  index: number;
  item: PrescribedMedicineItem;
  activeMedicines: ActiveMedicineOption[];
  frequentMedicineIds?: string[];
  errorMessage?: string;
  duplicateError?: string;
  stockWarning?: string;
  isFocusedForEdit?: boolean;
  onUpdate: (index: number, updated: PrescribedMedicineItem) => void;
  onRemove: (index: number) => void;
  onEnterAturanPakai: () => void;
  onConvertToCustom: (index: number, nama: string) => void;
}

export function BarisObatDiberikan({
  index,
  item,
  activeMedicines,
  frequentMedicineIds,
  errorMessage,
  duplicateError,
  stockWarning,
  isFocusedForEdit,
  onUpdate,
  onRemove,
  onEnterAturanPakai,
  onConvertToCustom,
}: BarisObatDiberikanProps) {
  const isFromStock = Boolean(item.medicineId && item.medicineId.trim());
  const selectedMed = activeMedicines.find((m) => m.id === item.medicineId);

  const jumlahInputRef = useRef<HTMLInputElement>(null);
  const customNamaInputRef = useRef<HTMLInputElement>(null);

  // Fokus otomatis jika row ini baru saja dibuat atau di-trigger
  useEffect(() => {
    if (isFocusedForEdit) {
      if (!isFromStock) {
        customNamaInputRef.current?.focus();
      }
    }
  }, [isFocusedForEdit, isFromStock]);

  const handleSelectMed = (med: ActiveMedicineOption) => {
    onUpdate(index, {
      ...item,
      medicineId: med.id,
      namaObat: med.nama,
      jumlahKeluar: item.jumlahKeluar && item.jumlahKeluar > 0 ? item.jumlahKeluar : 1,
      jumlah: `${item.jumlahKeluar && item.jumlahKeluar > 0 ? item.jumlahKeluar : 1} ${med.satuan}`,
    });

    // Alur cepat: fokus otomatis pindah ke kolom jumlah
    setTimeout(() => {
      jumlahInputRef.current?.focus();
      jumlahInputRef.current?.select();
    }, 50);
  };

  const handleJumlahKeluarChange = (valStr: string) => {
    const n = parseInt(valStr, 10);
    const validNum = isNaN(n) ? undefined : n;
    onUpdate(index, {
      ...item,
      jumlahKeluar: validNum,
      jumlah: selectedMed && validNum ? `${validNum} ${selectedMed.satuan}` : valStr,
    });
  };

  return (
    <div className="p-3.5 bg-sunken/40 border border-line rounded-lg space-y-3">
      <div className="flex flex-wrap sm:flex-nowrap items-start gap-3">
        {/* Kolom Pemilih Obat atau Nama Bebas */}
        <div className="flex-1 min-w-56">
          <div className="flex items-center justify-between mb-1">
            <label
              htmlFor={`med-nama-${index}`}
              className="text-xs font-semibold text-ink"
            >
              {isFromStock ? "Pilih Obat (Stok)" : "Nama Obat Bebas"}{" "}
              <span className="text-danger">*</span>
            </label>
            {!isFromStock && (
              <span className="text-[11px] text-ink-2 font-normal">
                Tidak mengurangi stok
              </span>
            )}
          </div>

          {isFromStock ? (
            <div>
              <PemilihObat
                id={`med-nama-${index}`}
                value={item.namaObat}
                selectedMedicineId={item.medicineId}
                activeMedicines={activeMedicines}
                frequentMedicineIds={frequentMedicineIds}
                onSelectMedicine={handleSelectMed}
                onConvertToCustom={(nama) => onConvertToCustom(index, nama)}
              />
              {selectedMed && (
                <p className="text-xs text-teal-800 font-medium mt-1">
                  Stok tersedia:{" "}
                  <span className="font-semibold tabular-nums">
                    {selectedMed.stokTersedia} {selectedMed.satuan}
                  </span>
                </p>
              )}
            </div>
          ) : (
            <div>
              <input
                ref={customNamaInputRef}
                id={`med-nama-${index}`}
                type="text"
                value={item.namaObat}
                onChange={(e) => onUpdate(index, { ...item, namaObat: e.target.value })}
                placeholder="mis. Paracetamol Syrup / Obat luar"
                className="w-full px-3 py-2 text-base bg-card border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-12"
              />
              <p className="text-[11px] text-ink-2 mt-1">
                Tidak tercatat di stok. Stok tidak berkurang.
              </p>
            </div>
          )}

          {/* Pesan Kesalahan Duplikat atau Nama */}
          {(duplicateError || errorMessage) && (
            <p className="text-xs text-danger mt-1 font-medium flex items-center gap-1">
              <AlertCircle size={13} aria-hidden />
              <span>{duplicateError || errorMessage}</span>
            </p>
          )}

          {/* Peringatan stok draf saat dipulihkan */}
          {stockWarning && (
            <p className="text-xs text-warning mt-1 font-medium flex items-center gap-1">
              <AlertCircle size={13} aria-hidden />
              <span>{stockWarning}</span>
            </p>
          )}
        </div>

        {/* Kolom Jumlah */}
        <div className="w-full sm:w-44">
          <label
            htmlFor={`med-jumlah-${index}`}
            className="block text-xs font-semibold text-ink mb-1"
          >
            Jumlah <span className="text-danger">*</span>
          </label>

          {isFromStock ? (
            <div className="flex items-center gap-2">
              <input
                ref={jumlahInputRef}
                id={`med-jumlah-${index}`}
                type="number"
                min={1}
                max={selectedMed?.stokTersedia}
                value={item.jumlahKeluar ?? ""}
                onChange={(e) => handleJumlahKeluarChange(e.target.value)}
                className="w-24 px-3 py-2 text-base text-ink bg-card border border-line rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-12 tabular-nums"
              />
              {selectedMed && (
                <span className="text-xs text-ink-2 font-medium shrink-0">
                  {selectedMed.satuan}
                </span>
              )}
            </div>
          ) : (
            <input
              id={`med-jumlah-${index}`}
              type="text"
              value={item.jumlah ?? ""}
              onChange={(e) => onUpdate(index, { ...item, jumlah: e.target.value })}
              placeholder="mis. 1 botol"
              className="w-full px-3 py-2 text-base bg-card border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-12"
            />
          )}
        </div>

        {/* Kolom Aturan Pakai */}
        <div className="w-full sm:w-56">
          <label
            htmlFor={`med-aturan-${index}`}
            className="block text-xs font-semibold text-ink mb-1"
          >
            Aturan Pakai <span className="text-ink-2 font-normal">(opsional)</span>
          </label>
          <input
            id={`med-aturan-${index}`}
            type="text"
            value={item.aturanPakai ?? ""}
            onChange={(e) => onUpdate(index, { ...item, aturanPakai: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                onEnterAturanPakai();
              }
            }}
            placeholder="mis. 3x1 sehari sesudah makan"
            className="w-full px-3 py-2 text-base bg-card border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-12"
          />
        </div>

        {/* Tombol Hapus */}
        <div className="pt-6 sm:pt-6">
          <button
            type="button"
            onClick={() => onRemove(index)}
            aria-label={`Hapus ${item.namaObat || "obat ini"}`}
            className="min-h-12 min-w-12 flex items-center justify-center text-ink-2 hover:text-danger hover:bg-danger/10 rounded-lg transition-colors border border-transparent hover:border-danger/20"
          >
            <Trash2 size={18} aria-hidden />
          </button>
        </div>
      </div>
    </div>
  );
}
