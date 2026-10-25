"use client";

import { useState, useMemo } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { PenyusunObatDesktop } from "./penyusun-obat-desktop";
import { BarisObatRamping } from "./baris-obat-ramping";
import { SheetObatMobile } from "./sheet-obat-mobile";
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
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [isMobileSheetOpen, setIsMobileSheetOpen] = useState(false);
  const [mobileEditingIndex, setMobileEditingIndex] = useState<number | null>(null);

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

  const handleAdd = (item: PrescribedMedicineItem) => {
    onChange([...items, item]);
  };

  const handleUpdate = (index: number, updated: PrescribedMedicineItem) => {
    const next = [...items];
    next[index] = updated;
    onChange(next);
    setEditingIndex(null);
  };

  const handleRemove = (index: number) => {
    const next = items.filter((_, idx) => idx !== index);
    onChange(next);
    if (editingIndex === index) {
      setEditingIndex(null);
    }
  };

  const handleDesktopEdit = (index: number) => {
    setEditingIndex(index);
  };

  const handleMobileEdit = (index: number) => {
    setMobileEditingIndex(index);
    setIsMobileSheetOpen(true);
  };

  const handleMobileSheetSubmit = (
    item: PrescribedMedicineItem,
    index: number | null,
  ) => {
    if (index !== null) {
      handleUpdate(index, item);
    } else {
      handleAdd(item);
    }
    setMobileEditingIndex(null);
  };

  const editingItem = editingIndex !== null ? items[editingIndex] || null : null;
  const mobileEditingItem =
    mobileEditingIndex !== null ? items[mobileEditingIndex] || null : null;

  return (
    <div className="space-y-4">
      {/* Header Bagian */}
      <div>
        <h3 className="text-sm font-semibold text-ink">{title}</h3>
        {subtitle && <p className="text-xs text-ink-2 mt-0.5">{subtitle}</p>}
      </div>

      {/* Penyusun Satu Baris Desktop (>= 768px) */}
      <PenyusunObatDesktop
        activeMedicines={activeMedicines}
        frequentMedicineIds={frequentMedicineIds}
        existingItems={items}
        editingIndex={editingIndex}
        editingItem={editingItem}
        onAdd={handleAdd}
        onUpdate={handleUpdate}
        onCancelEdit={() => setEditingIndex(null)}
      />

      {/* Konten Daftar Ramping / Keadaan Kosong */}
      {items.length === 0 ? (
        <p className="text-xs text-ink-2 py-3">
          Belum ada obat. Cari obat di atas untuk menambahkan.
        </p>
      ) : (
        <div className="border border-line rounded-lg divide-y divide-line bg-card">
          {items.map((item, idx) => (
            <BarisObatRamping
              key={idx}
              index={idx}
              item={item}
              activeMedicines={activeMedicines}
              duplicateError={duplicateMap[idx]}
              stockWarning={stockWarnings[idx]}
              onEdit={(i) => {
                if (typeof window !== "undefined" && window.innerWidth >= 768) {
                  handleDesktopEdit(i);
                } else {
                  handleMobileEdit(i);
                }
              }}
              onRemove={handleRemove}
            />
          ))}
        </div>
      )}

      {/* Tombol Tambah Obat di HP (< 768px): Secondary, Lebar Penuh */}
      <div className="md:hidden pt-1">
        <Button
          type="button"
          variant="secondary"
          fullWidth
          onClick={() => {
            setMobileEditingIndex(null);
            setIsMobileSheetOpen(true);
          }}
          className="min-h-12 flex items-center justify-center gap-2"
        >
          <Plus size={16} aria-hidden />
          <span>Tambah obat</span>
        </Button>
      </div>

      {/* Bottom Sheet 90dvh Mobile */}
      <SheetObatMobile
        isOpen={isMobileSheetOpen}
        editingIndex={mobileEditingIndex}
        initialItem={mobileEditingItem}
        activeMedicines={activeMedicines}
        frequentMedicineIds={frequentMedicineIds}
        existingItems={items}
        onClose={() => {
          setIsMobileSheetOpen(false);
          setMobileEditingIndex(null);
        }}
        onSubmit={handleMobileSheetSubmit}
      />
    </div>
  );
}
