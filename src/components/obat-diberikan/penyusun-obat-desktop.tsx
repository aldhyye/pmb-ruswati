"use client";

import React from "react";
import { Button } from "@/components/ui/Button";
import { PemilihObat } from "./pemilih-obat";
import { usePenyusunObat } from "./use-penyusun-obat";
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

export interface PenyusunObatDesktopHandle {
  validateCanProceed: () => boolean;
}

export const PenyusunObatDesktop = React.forwardRef<
  PenyusunObatDesktopHandle,
  PenyusunObatDesktopProps
>(function PenyusunObatDesktop(
  {
    activeMedicines,
    frequentMedicineIds = [],
    existingItems,
    editingIndex,
    editingItem,
    onAdd,
    onUpdate,
    onCancelEdit,
  }: PenyusunObatDesktopProps,
  ref,
) {
  const {
    selectedMed,
    stokTersediaEfektif,
    isCustom,
    jumlah,
    setJumlah,
    satuan,
    setSatuan,
    kurangiStokManual,
    setKurangiStokManual,
    butuhKurangiStokManual,
    jumlahKosongError,
    hasAnyInput,
    resetSignal,
    aturanPakai,
    setAturanPakai,
    setSearchQuery,
    builderError,
    currentDisplayValue,
    pemilihInputRef,
    jumlahInputRef,
    satuanInputRef,
    kurangiStokInputRef,
    aturanPakaiInputRef,
    handleSelectMedicine,
    handleConvertToCustom,
    handleClearMedicine,
    handleJumlahBlur,
    handleReset,
    handleSubmit,
    handleKeyDownEnter,
    checkCanProceed,
  } = usePenyusunObat({
    activeMedicines,
    existingItems,
    editingIndex,
    editingItem,
    onAdd,
    onUpdate,
    onCancelEdit,
  });

  React.useImperativeHandle(ref, () => ({
    validateCanProceed: checkCanProceed,
  }));

  return (
    <div className="@container bg-sunken border border-line rounded-xl p-4 space-y-3">
      {/* Baris 1: Label Obat dan Pemilih Selebar Penuh */}
      <div>
        <label
          htmlFor="pemilih-obat-desktop"
          className="block text-[0.8125rem] font-medium text-ink-2 mb-1"
        >
          Obat
        </label>
        <PemilihObat
          id="pemilih-obat-desktop"
          value={currentDisplayValue}
          selectedMedicineId={selectedMed?.id || null}
          activeMedicines={activeMedicines}
          frequentMedicineIds={frequentMedicineIds}
          placeholder="Ketik untuk mencari obat dari inventaris atau catat obat lain..."
          inputRef={pemilihInputRef}
          onSelectMedicine={handleSelectMedicine}
          onConvertToCustom={handleConvertToCustom}
          onClear={handleClearMedicine}
          onQueryChange={setSearchQuery}
          resetSignal={resetSignal}
        />
      </div>

      {/* Baris 2: Jumlah (96px), Satuan (128px), Aturan pakai (sisa lebar). < 480px: 2 baris */}
      <div className="flex flex-col @[480px]:flex-row gap-3 @[480px]:items-start">
        <div className="flex gap-3 shrink-0">
          {/* Kolom Jumlah */}
          <div className="w-24 shrink-0">
            <label
              htmlFor="input-jumlah-obat"
              className="block text-[0.8125rem] font-medium text-ink-2 mb-1"
            >
              Jumlah
            </label>
            <input
              id="input-jumlah-obat"
              ref={jumlahInputRef}
              type="text"
              inputMode="text"
              value={jumlah}
              onChange={(e) => setJumlah(e.target.value)}
              onBlur={handleJumlahBlur}
              onKeyDown={handleKeyDownEnter}
              placeholder="1"
              aria-label="Jumlah obat"
              className="w-full h-11 px-3 text-center bg-card border border-line rounded-lg text-sm text-ink tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
            />
          </div>

          {/* Kolom Satuan (128px) */}
          <div className="w-32 shrink-0">
            <label
              htmlFor="input-satuan-obat"
              className="block text-[0.8125rem] font-medium text-ink-2 mb-1"
            >
              Satuan
            </label>
            <input
              id="input-satuan-obat"
              ref={satuanInputRef}
              type="text"
              value={satuan}
              onChange={(e) => setSatuan(e.target.value)}
              onKeyDown={handleKeyDownEnter}
              placeholder="Satuan"
              maxLength={20}
              aria-label="Satuan obat"
              className="w-full h-11 px-3 bg-card border border-line rounded-lg text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
            />
          </div>
        </div>

        {/* Kolom Aturan Pakai (Sisa Lebar, Opsional) */}
        <div className="flex-1 min-w-0">
          <label
            htmlFor="input-aturan-pakai-obat"
            className="block text-[0.8125rem] font-medium text-ink-2 mb-1"
          >
            Aturan pakai{" "}
            <span className="text-xs text-ink-2/70 font-normal">(opsional)</span>
          </label>
          <input
            id="input-aturan-pakai-obat"
            ref={aturanPakaiInputRef}
            type="text"
            value={aturanPakai}
            onChange={(e) => setAturanPakai(e.target.value)}
            onKeyDown={handleKeyDownEnter}
            placeholder="mis. 3x1 sesudah makan"
            aria-label="Aturan pakai obat"
            className="w-full h-11 px-3 bg-card border border-line rounded-lg text-sm text-ink placeholder:text-ink-2/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
          />
        </div>
      </div>

      {/* Baris 3 (Hanya bila perlu): Kolom Kurangi Stok */}
      {selectedMed && butuhKurangiStokManual && (
        <div className="space-y-1 pt-0.5">
          <div className="w-44">
            <label
              htmlFor="input-kurangi-stok-manual"
              className="block text-[0.8125rem] font-medium text-ink-2 mb-1"
            >
              Kurangi stok ({selectedMed.satuan})
            </label>
            <input
              id="input-kurangi-stok-manual"
              ref={kurangiStokInputRef}
              type="text"
              inputMode="numeric"
              value={kurangiStokManual}
              onChange={(e) => setKurangiStokManual(e.target.value)}
              onKeyDown={handleKeyDownEnter}
              placeholder="0"
              aria-label={`Kurangi stok dalam ${selectedMed.satuan}`}
              className="w-full h-11 px-3 text-center bg-card border border-line rounded-lg text-sm text-ink tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
            />
          </div>
          <p className="text-xs text-ink-2">
            Satuan berbeda dari stok ({selectedMed.satuan}). Isi berapa{" "}
            {selectedMed.satuan} yang dikurangi dari stok.
          </p>
        </div>
      )}

      {/* Pesan Galat Validasi Panel */}
      {(builderError || jumlahKosongError) && (
        <div
          className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-danger font-medium pt-0.5"
          role="alert"
        >
          <span>{builderError || jumlahKosongError}</span>
          {builderError?.includes("Obat belum ditambahkan") && (
            <button
              type="button"
              onClick={handleReset}
              className="underline font-semibold text-teal-800 hover:text-teal-900 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded px-1 py-0.5"
            >
              Kosongkan isian
            </button>
          )}
        </div>
      )}

      {/* Baris 4: Info Stok & Tombol Tambah Obat Rata Kanan */}
      <div className="flex items-center justify-between pt-1">
        <div className="text-xs text-ink-2">
          {selectedMed && !butuhKurangiStokManual && (
            <p>
              Stok tersedia:{" "}
              <span className="font-semibold text-ink tabular-nums">
                {stokTersediaEfektif ?? selectedMed.stokTersedia} {selectedMed.satuan}
              </span>
            </p>
          )}
          {isCustom && (
            <p className="italic">Obat lain (tidak mengurangi stok inventaris)</p>
          )}
        </div>

        <div className="flex items-center gap-2 ml-auto">
          {(editingIndex !== null || hasAnyInput) && (
            <Button
              type="button"
              variant="ghost"
              onClick={handleReset}
              className="h-11 px-4 text-sm"
            >
              Batal
            </Button>
          )}
          <Button
            type="button"
            variant="primary"
            onClick={handleSubmit}
            className="h-11 px-5 text-sm font-semibold"
          >
            {editingIndex !== null ? "Simpan perubahan" : "Tambah obat"}
          </Button>
        </div>
      </div>
    </div>
  );
});
