"use client";

import React from "react";
import { Button } from "@/components/ui/Button";
import { PemilihObat } from "./pemilih-obat";
import { usePenyusunObat } from "./use-penyusun-obat";
import { PenyusunObatCompact } from "./penyusun-obat-compact";
import type { ActiveMedicineOption, PrescribedMedicineItem } from "./types";

interface PenyusunObatDesktopProps {
  activeMedicines: ActiveMedicineOption[];
  frequentMedicineIds?: string[];
  existingItems: PrescribedMedicineItem[];
  editingIndex: number | null;
  editingItem: PrescribedMedicineItem | null;
  onAdd: (item: PrescribedMedicineItem) => void;
  onUpdate: (index: number, item: PrescribedMedicineItem) => void;
  onCancelEdit?: () => void;
}

export function PenyusunObatDesktop({
  activeMedicines,
  frequentMedicineIds = [],
  existingItems,
  editingIndex,
  editingItem,
  onAdd,
  onUpdate,
  onCancelEdit,
}: PenyusunObatDesktopProps) {
  const {
    selectedMed,
    isCustom,
    jumlah,
    setJumlah,
    satuanCustom,
    setSatuanCustom,
    aturanPakai,
    setAturanPakai,
    builderError,
    currentDisplayValue,
    pemilihInputRef,
    jumlahInputRef,
    satuanInputRef,
    aturanPakaiInputRef,
    handleSelectMedicine,
    handleConvertToCustom,
    handleReset,
    handleSubmit,
    handleKeyDownEnter,
  } = usePenyusunObat({
    activeMedicines,
    existingItems,
    editingIndex,
    editingItem,
    onAdd,
    onUpdate,
    onCancelEdit,
  });

  return (
    <div className="border-b border-line bg-sunken">
      {/* 1. Baris Penyusun Desktop (>= 720px): Grid Satu Baris 56px */}
      <div className="penyusun-desktop-grid grid-obat-diberikan h-14">
        {/* Kolom 1: Pemilih Obat */}
        <div>
          <PemilihObat
            value={currentDisplayValue}
            selectedMedicineId={selectedMed?.id || null}
            activeMedicines={activeMedicines}
            frequentMedicineIds={frequentMedicineIds}
            placeholder="Cari atau pilih obat..."
            inputRef={pemilihInputRef}
            onSelectMedicine={handleSelectMedicine}
            onConvertToCustom={handleConvertToCustom}
          />
        </div>

        {/* Kolom 2: Jumlah */}
        <div>
          <input
            ref={jumlahInputRef}
            type="text"
            inputMode={selectedMed ? "numeric" : "text"}
            value={jumlah}
            onChange={(e) => setJumlah(e.target.value)}
            onKeyDown={handleKeyDownEnter}
            placeholder="Jml"
            aria-label="Jumlah obat"
            className="w-full h-10 px-2 text-center bg-card border border-line rounded-lg text-sm text-ink tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
          />
        </div>

        {/* Kolom 3: Satuan */}
        <div>
          {selectedMed ? (
            <div
              title="Satuan mengikuti data obat"
              className="text-xs sm:text-sm text-ink-2 font-medium truncate px-1"
            >
              {selectedMed.satuan}
            </div>
          ) : isCustom ? (
            <input
              ref={satuanInputRef}
              type="text"
              value={satuanCustom}
              onChange={(e) => setSatuanCustom(e.target.value)}
              onKeyDown={handleKeyDownEnter}
              placeholder="Satuan..."
              maxLength={20}
              aria-label="Satuan obat"
              className="w-full h-10 px-2.5 bg-card border border-line rounded-lg text-xs sm:text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
            />
          ) : (
            <span className="text-xs text-ink-2/60 italic px-1">-</span>
          )}
        </div>

        {/* Kolom 4: Aturan Pakai */}
        <div>
          <input
            ref={aturanPakaiInputRef}
            type="text"
            value={aturanPakai}
            onChange={(e) => setAturanPakai(e.target.value)}
            onKeyDown={handleKeyDownEnter}
            placeholder="Aturan pakai (opsional, mis. 3x1)"
            aria-label="Aturan pakai obat"
            className="w-full h-10 px-3 bg-card border border-line rounded-lg text-xs sm:text-sm text-ink placeholder:text-ink-2/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
          />
        </div>

        {/* Kolom 5: Aksi */}
        <div className="flex items-center gap-1.5 justify-center">
          <Button
            type="button"
            variant="primary"
            onClick={handleSubmit}
            className="w-full h-10 min-h-10 text-xs font-semibold px-2"
          >
            {editingIndex !== null ? "Simpan" : "Tambah"}
          </Button>
          {editingIndex !== null && (
            <Button
              type="button"
              variant="ghost"
              onClick={handleReset}
              className="h-10 min-h-10 px-2 text-xs"
            >
              Batal
            </Button>
          )}
        </div>
      </div>

      {/* 2. Baris Penyusun Dua Baris (< 720px container query) */}
      <PenyusunObatCompact
        currentDisplayValue={currentDisplayValue}
        selectedMed={selectedMed}
        isCustom={isCustom}
        activeMedicines={activeMedicines}
        frequentMedicineIds={frequentMedicineIds}
        pemilihInputRef={pemilihInputRef}
        onSelectMedicine={handleSelectMedicine}
        onConvertToCustom={handleConvertToCustom}
        jumlah={jumlah}
        setJumlah={setJumlah}
        satuanCustom={satuanCustom}
        setSatuanCustom={setSatuanCustom}
        aturanPakai={aturanPakai}
        setAturanPakai={setAturanPakai}
        onKeyDownEnter={handleKeyDownEnter}
        onSubmit={handleSubmit}
        editingIndex={editingIndex}
      />

      {/* 3. Baris Keterangan Stok & Pesan Galat (Tinggi Tetap 26px agar Tidak Melompat) */}
      <div className="min-h-[26px] h-[26px] px-4 flex items-center justify-between text-xs bg-card border-t border-line">
        <div>
          {selectedMed && !builderError && (
            <p className="text-ink-2">
              Stok tersedia:{" "}
              <strong className="font-semibold text-ink tabular-nums">
                {selectedMed.stokTersedia} {selectedMed.satuan}
              </strong>
            </p>
          )}
          {isCustom && !builderError && (
            <p className="text-ink-2 italic">
              Obat lain (tidak mengurangi stok inventaris).
            </p>
          )}
        </div>
        {builderError && (
          <p className="text-danger font-medium" role="alert">
            {builderError}
          </p>
        )}
      </div>
    </div>
  );
}
