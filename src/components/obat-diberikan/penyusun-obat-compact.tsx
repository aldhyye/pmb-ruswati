"use client";

import React from "react";
import { Button } from "@/components/ui/Button";
import { PemilihObat } from "./pemilih-obat";
import type { ActiveMedicineOption } from "./types";

interface PenyusunObatCompactProps {
  currentDisplayValue: string;
  selectedMed: ActiveMedicineOption | null;
  isCustom: boolean;
  activeMedicines: ActiveMedicineOption[];
  frequentMedicineIds?: string[];
  pemilihInputRef: React.RefObject<HTMLInputElement | null>;
  onSelectMedicine: (med: ActiveMedicineOption) => void;
  onConvertToCustom: (nama: string) => void;
  jumlah: string;
  setJumlah: (val: string) => void;
  satuanCustom: string;
  setSatuanCustom: (val: string) => void;
  aturanPakai: string;
  setAturanPakai: (val: string) => void;
  onKeyDownEnter: (e: React.KeyboardEvent) => void;
  onSubmit: () => void;
  editingIndex: number | null;
}

export function PenyusunObatCompact({
  currentDisplayValue,
  selectedMed,
  isCustom,
  activeMedicines,
  frequentMedicineIds = [],
  pemilihInputRef,
  onSelectMedicine,
  onConvertToCustom,
  jumlah,
  setJumlah,
  satuanCustom,
  setSatuanCustom,
  aturanPakai,
  setAturanPakai,
  onKeyDownEnter,
  onSubmit,
  editingIndex,
}: PenyusunObatCompactProps) {
  return (
    <div className="penyusun-compact-grid">
      <PemilihObat
        value={currentDisplayValue}
        selectedMedicineId={selectedMed?.id || null}
        activeMedicines={activeMedicines}
        frequentMedicineIds={frequentMedicineIds}
        placeholder="Cari atau pilih obat..."
        inputRef={pemilihInputRef}
        onSelectMedicine={onSelectMedicine}
        onConvertToCustom={onConvertToCustom}
      />
      <div className="flex items-center gap-2">
        <input
          type="text"
          inputMode={selectedMed ? "numeric" : "text"}
          value={jumlah}
          onChange={(e) => setJumlah(e.target.value)}
          onKeyDown={onKeyDownEnter}
          placeholder="Jml"
          aria-label="Jumlah obat"
          className="w-20 h-10 px-2 text-center bg-card border border-line rounded-lg text-sm text-ink tabular-nums"
        />
        {selectedMed ? (
          <span
            title="Satuan mengikuti data obat"
            className="text-xs text-ink-2 font-medium px-2 py-2 bg-card border border-line rounded-lg truncate min-w-16"
          >
            {selectedMed.satuan}
          </span>
        ) : isCustom ? (
          <input
            type="text"
            value={satuanCustom}
            onChange={(e) => setSatuanCustom(e.target.value)}
            onKeyDown={onKeyDownEnter}
            placeholder="Satuan"
            maxLength={20}
            className="w-24 h-10 px-2.5 bg-card border border-line rounded-lg text-xs text-ink"
          />
        ) : null}
        <input
          type="text"
          value={aturanPakai}
          onChange={(e) => setAturanPakai(e.target.value)}
          onKeyDown={onKeyDownEnter}
          placeholder="Aturan pakai"
          className="flex-1 h-10 px-3 bg-card border border-line rounded-lg text-xs text-ink"
        />
        <Button
          type="button"
          variant="primary"
          onClick={onSubmit}
          className="h-10 min-h-10 px-4 text-xs font-semibold shrink-0"
        >
          {editingIndex !== null ? "Simpan" : "Tambah"}
        </Button>
      </div>
    </div>
  );
}
