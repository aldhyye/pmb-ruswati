"use client";

import { useState, useMemo } from "react";
import { Pill, Plus } from "lucide-react";
import { BarisObatDiberikan } from "./baris-obat-diberikan";
import type { ActiveMedicineOption, PrescribedMedicineItem } from "./types";

export interface DaftarObatDiberikanProps {
  items: PrescribedMedicineItem[];
  onChange: (items: PrescribedMedicineItem[]) => void;
  activeMedicines: ActiveMedicineOption[];
  frequentMedicineIds?: string[];
  stockWarnings?: Record<number, string>;
  title?: string;
  subtitle?: string;
}

export function DaftarObatDiberikan({
  items,
  onChange,
  activeMedicines,
  frequentMedicineIds = [],
  stockWarnings = {},
  title = "Obat yang diberikan (jika ada)",
  subtitle = "Pemberian obat dari inventaris stok klinik atau obat lain.",
}: DaftarObatDiberikanProps) {
  const [newlyAddedIndex, setNewlyAddedIndex] = useState<number | null>(null);

  // Deteksi duplikasi ID obat dari stok di sisi klien
  const duplicateMap = useMemo(() => {
    const map: Record<number, string> = {};
    const seen = new Map<string, number>();

    items.forEach((item, idx) => {
      const mId = item.medicineId?.trim();
      if (mId) {
        if (seen.has(mId)) {
          map[idx] = "Obat ini sudah ada di baris lain";
        } else {
          seen.set(mId, idx);
        }
      }
    });

    return map;
  }, [items]);

  const handleAddFromStock = () => {
    const nextIdx = items.length;
    setNewlyAddedIndex(nextIdx);
    onChange([
      ...items,
      {
        medicineId: "",
        namaObat: "",
        jumlahKeluar: 1,
        jumlah: "1",
        aturanPakai: "",
      },
    ]);
  };

  const handleAddCustom = () => {
    const nextIdx = items.length;
    setNewlyAddedIndex(nextIdx);
    onChange([
      ...items,
      {
        medicineId: "",
        namaObat: "",
        jumlahKeluar: null,
        jumlah: "",
        aturanPakai: "",
      },
    ]);
  };

  const handleUpdate = (index: number, updated: PrescribedMedicineItem) => {
    const next = [...items];
    next[index] = updated;
    onChange(next);
  };

  const handleRemove = (index: number) => {
    const next = items.filter((_, idx) => idx !== index);
    onChange(next);
  };

  const handleConvertToCustom = (index: number, nama: string) => {
    const next = [...items];
    next[index] = {
      medicineId: null,
      namaObat: nama,
      jumlahKeluar: null,
      jumlah: "",
      aturanPakai: next[index]?.aturanPakai || "",
    };
    setNewlyAddedIndex(index);
    onChange(next);
  };

  return (
    <section className="bg-card border border-line rounded-xl p-5 space-y-4">
      {/* Header Bagian */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-2.5">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-teal-50 flex items-center justify-center text-teal-700">
            <Pill size={18} aria-hidden />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-ink">{title}</h3>
            <p className="text-xs text-ink-2">{subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleAddFromStock}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-teal-700 bg-teal-50 hover:bg-teal-100 rounded-lg border border-teal-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-12"
          >
            <Plus size={14} aria-hidden />
            <span>Tambah Obat dari Stok</span>
          </button>
        </div>
      </div>

      {/* Konten Daftar / Keadaan Kosong */}
      {items.length === 0 ? (
        <div className="p-6 text-center border border-dashed border-line rounded-lg bg-sunken/20 space-y-2">
          <p className="text-xs text-ink-2">
            Belum ada obat yang diberikan pada kunjungan ini.
          </p>
          <div className="flex items-center justify-center gap-4 pt-1">
            <button
              type="button"
              onClick={handleAddFromStock}
              className="text-xs font-semibold text-teal-700 hover:underline min-h-12 inline-flex items-center"
            >
              + Tambah dari Stok
            </button>
            <span className="text-line-strong">•</span>
            <button
              type="button"
              onClick={handleAddCustom}
              className="text-xs font-medium text-ink-2 hover:text-ink hover:underline min-h-12 inline-flex items-center"
            >
              Tambah obat lain (tidak mengurangi stok)
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item, idx) => (
            <BarisObatDiberikan
              key={idx}
              index={idx}
              item={item}
              activeMedicines={activeMedicines}
              frequentMedicineIds={frequentMedicineIds}
              duplicateError={duplicateMap[idx]}
              stockWarning={stockWarnings[idx]}
              isFocusedForEdit={newlyAddedIndex === idx}
              onUpdate={handleUpdate}
              onRemove={handleRemove}
              onEnterAturanPakai={handleAddFromStock}
              onConvertToCustom={handleConvertToCustom}
            />
          ))}

          {/* Bar Aksi Bawah */}
          <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleAddFromStock}
              className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline min-h-12"
            >
              <Plus size={14} aria-hidden />
              <span>Tambah Obat dari Stok</span>
            </button>
            <button
              type="button"
              onClick={handleAddCustom}
              className="text-xs text-ink-2 hover:text-ink hover:underline font-medium min-h-12 inline-flex items-center"
            >
              Tambah obat lain (tidak mengurangi stok)
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
