"use client";

import { useState, useMemo, useRef, useImperativeHandle, forwardRef } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import {
  PenyusunObatDesktop,
  type PenyusunObatDesktopHandle,
} from "./penyusun-obat-desktop";
import { BarisObatRamping } from "./baris-obat-ramping";
import { SheetObatMobile } from "./sheet-obat-mobile";
import type { ActiveMedicineOption, PrescribedMedicineItem } from "./types";

export interface DaftarObatDiberikanRef {
  validateCanProceed: () => boolean;
}

export interface DaftarObatDiberikanProps {
  items: PrescribedMedicineItem[];
  onChange: (items: PrescribedMedicineItem[]) => void;
  activeMedicines: ActiveMedicineOption[];
  frequentMedicineIds?: string[];
  stockWarnings?: Record<number, string>;
  itemErrors?: Record<number, string[]>;
  title?: string;
  subtitle?: string;
  isOptional?: boolean;
}

export const DaftarObatDiberikan = forwardRef<
  DaftarObatDiberikanRef,
  DaftarObatDiberikanProps
>(function DaftarObatDiberikan(
  {
    items,
    onChange,
    activeMedicines,
    frequentMedicineIds = [],
    stockWarnings = {},
    itemErrors = {},
    title = "Obat yang diberikan",
    subtitle,
    isOptional = false,
  }: DaftarObatDiberikanProps,
  ref,
) {
  const desktopRef = useRef<PenyusunObatDesktopHandle>(null);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [isMobileSheetOpen, setIsMobileSheetOpen] = useState(false);
  const [mobileEditingIndex, setMobileEditingIndex] = useState<number | null>(null);

  useImperativeHandle(ref, () => ({
    validateCanProceed: () => {
      if (desktopRef.current) {
        return desktopRef.current.validateCanProceed();
      }
      return true;
    },
  }));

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
        <div className="flex items-center gap-1.5">
          <h3 className="text-sm font-semibold text-ink">{title}</h3>
          {isOptional && (
            <span className="text-xs text-ink-2 font-normal">(opsional)</span>
          )}
        </div>
        {subtitle && <p className="text-xs text-ink-2 mt-0.5">{subtitle}</p>}
      </div>

      {/* Desktop (>= 768px): Panel Penyusun Langsung di Halaman + Daftar Ramping Tanpa Kotak */}
      <div className="hidden md:block space-y-3">
        <PenyusunObatDesktop
          ref={desktopRef}
          activeMedicines={activeMedicines}
          frequentMedicineIds={frequentMedicineIds}
          existingItems={items}
          editingIndex={editingIndex}
          editingItem={editingItem}
          onAdd={handleAdd}
          onUpdate={handleUpdate}
          onCancelEdit={() => setEditingIndex(null)}
        />

        {items.length === 0 ? (
          <div className="py-2 px-1 text-sm text-ink-2">
            Belum ada obat yang ditambahkan.
          </div>
        ) : (
          <div className="divide-y divide-line">
            {items.map((item, idx) => (
              <BarisObatRamping
                key={idx}
                index={idx}
                item={item}
                activeMedicines={activeMedicines}
                duplicateError={duplicateMap[idx]}
                stockWarning={stockWarnings[idx]}
                itemErrors={itemErrors?.[idx]}
                onEdit={handleDesktopEdit}
                onRemove={handleRemove}
              />
            ))}
          </div>
        )}
      </div>

      {/* Mobile (< 768px): Daftar Ramping Tanpa Kotak + Tombol Buka Sheet */}
      <div className="md:hidden space-y-3">
        {items.length === 0 ? (
          <div className="py-2 px-1 text-sm text-ink-2">
            Belum ada obat yang ditambahkan.
          </div>
        ) : (
          <div className="divide-y divide-line">
            {items.map((item, idx) => (
              <BarisObatRamping
                key={idx}
                index={idx}
                item={item}
                activeMedicines={activeMedicines}
                duplicateError={duplicateMap[idx]}
                stockWarning={stockWarnings[idx]}
                itemErrors={itemErrors?.[idx]}
                onEdit={handleMobileEdit}
                onRemove={handleRemove}
              />
            ))}
          </div>
        )}

        {/* Tombol Tambah Obat di HP (< 768px): Secondary, Lebar Penuh */}
        <div className="pt-1">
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
      </div>

      {/* Bottom Sheet Mobile */}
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
});
