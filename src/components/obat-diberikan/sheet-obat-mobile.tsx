"use client";

import { createPortal } from "react-dom";
import { X, Check } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SheetObatPickerSection } from "./sheet-obat-picker-section";
import { useSheetObatForm } from "./use-sheet-obat-form";
import type { ActiveMedicineOption, PrescribedMedicineItem } from "./types";

interface SheetObatMobileProps {
  isOpen: boolean;
  editingIndex: number | null;
  initialItem?: PrescribedMedicineItem | null;
  activeMedicines: ActiveMedicineOption[];
  frequentMedicineIds?: string[];
  existingItems: PrescribedMedicineItem[];
  onClose: () => void;
  onSubmit: (item: PrescribedMedicineItem, index: number | null) => void;
}

export function SheetObatMobile({
  isOpen,
  editingIndex,
  initialItem,
  activeMedicines,
  frequentMedicineIds = [],
  existingItems,
  onClose,
  onSubmit,
}: SheetObatMobileProps) {
  const {
    query,
    setQuery,
    selectedMed,
    stokTersediaEfektif,
    customNama,
    isCustom,
    jumlah,
    setJumlah,
    satuan,
    setSatuan,
    kurangiStokManual,
    setKurangiStokManual,
    aturanPakai,
    setAturanPakai,
    errorMsg,
    jumlahKosongError,
    hasAnyInput,
    searchInputRef,
    butuhKurangiStokManual,
    handleSelectMed,
    handleSelectCustom,
    handleResetMedicine,
    handleJumlahBlur,
    handleReset,
    handleSave,
  } = useSheetObatForm({
    isOpen,
    editingIndex,
    initialItem,
    activeMedicines,
    existingItems,
    onSubmit,
    onClose,
  });

  if (!isOpen || typeof document === "undefined") return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={editingIndex !== null ? "Ubah obat" : "Tambah obat"}
      className="fixed inset-0 z-50 flex flex-col justify-end"
    >
      <div
        className="fixed inset-0 bg-ink/40 transition-opacity"
        onClick={onClose}
        aria-hidden
      />

      <div className="relative w-full h-[90dvh] max-h-[90dvh] bg-card rounded-t-2xl border-t border-line flex flex-col overflow-hidden z-10 shadow-xl">
        {/* Header Sheet */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-line shrink-0">
          <h3 className="text-base font-semibold text-ink">
            {editingIndex !== null ? "Ubah obat" : "Tambah obat"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="p-2 text-ink-2 hover:text-ink min-h-12 min-w-12 flex items-center justify-center rounded-lg"
          >
            <X size={20} aria-hidden />
          </button>
        </div>

        {/* Isi Formulir */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Obat yang Sedang Dipilih */}
          {(selectedMed || isCustom) && (
            <div className="p-3 bg-teal-50 border border-teal-200 rounded-lg flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-7 h-7 rounded-md bg-teal-700 text-white flex items-center justify-center shrink-0">
                  <Check size={16} aria-hidden />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink truncate">
                    {selectedMed ? selectedMed.nama : customNama}
                  </p>
                  <p className="text-xs text-ink-2">
                    {selectedMed
                      ? `Stok tersedia: ${stokTersediaEfektif ?? selectedMed.stokTersedia} ${selectedMed.satuan}`
                      : "Obat lain (tidak mengurangi stok)"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleResetMedicine}
                className="text-xs font-semibold text-danger hover:underline min-h-11 min-w-10 flex items-center justify-center"
              >
                Ganti
              </button>
            </div>
          )}

          {/* Kolom Cari dan Pilihan Obat */}
          {(!selectedMed && !isCustom) || query.trim() ? (
            <SheetObatPickerSection
              query={query}
              onQueryChange={setQuery}
              searchInputRef={searchInputRef}
              activeMedicines={activeMedicines}
              frequentMedicineIds={frequentMedicineIds}
              selectedMedicineId={selectedMed?.id || null}
              onSelectMedicine={handleSelectMed}
              onSelectCustom={handleSelectCustom}
            />
          ) : null}

          {/* Kolom Jumlah & Satuan */}
          <div className="space-y-3 pt-1">
            <div className="flex items-start gap-3">
              <div className="w-24 shrink-0">
                <label className="block text-[0.8125rem] font-medium text-ink-2 mb-1">
                  Jumlah <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  inputMode="text"
                  value={jumlah}
                  onChange={(e) => setJumlah(e.target.value)}
                  onBlur={handleJumlahBlur}
                  placeholder="1"
                  aria-label="Jumlah obat"
                  className="w-full h-11 px-3 text-center bg-card border border-line rounded-lg text-sm text-ink tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
                />
              </div>

              <div className="flex-1 min-w-0">
                <label className="block text-[0.8125rem] font-medium text-ink-2 mb-1">
                  Satuan <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  value={satuan}
                  onChange={(e) => setSatuan(e.target.value)}
                  placeholder="Satuan (mis. tablet, ml)"
                  maxLength={20}
                  aria-label="Satuan obat"
                  className="w-full h-11 px-3 bg-card border border-line rounded-lg text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
                />
              </div>
            </div>

            {/* Kolom Aturan Pakai */}
            <div>
              <label className="block text-[0.8125rem] font-medium text-ink-2 mb-1">
                Aturan pakai{" "}
                <span className="text-xs text-ink-2/70 font-normal">(opsional)</span>
              </label>
              <input
                type="text"
                value={aturanPakai}
                onChange={(e) => setAturanPakai(e.target.value)}
                placeholder="mis. 3x1 sesudah makan"
                className="w-full h-11 px-3.5 bg-card border border-line rounded-lg text-sm text-ink placeholder:text-ink-2/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
              />
            </div>

            {/* Kolom Kurangi Stok Manual bila butuh */}
            {selectedMed && butuhKurangiStokManual && (
              <div className="space-y-1 pt-1">
                <div className="w-44">
                  <label className="block text-[0.8125rem] font-medium text-ink-2 mb-1">
                    Kurangi stok ({selectedMed.satuan})
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={kurangiStokManual}
                    onChange={(e) => setKurangiStokManual(e.target.value)}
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

            {(errorMsg || jumlahKosongError) && (
              <p className="text-xs text-danger font-medium" role="alert">
                {errorMsg || jumlahKosongError}
              </p>
            )}
          </div>
        </div>

        {/* Footer Tombol Tambah di Dasar Sheet */}
        <div className="p-4 border-t border-line bg-paper/40 shrink-0 flex items-center gap-2">
          {(editingIndex !== null || hasAnyInput) && (
            <Button
              type="button"
              variant="ghost"
              onClick={handleReset}
              className="min-h-12 h-12 px-4 shrink-0"
            >
              Batal
            </Button>
          )}
          <Button
            type="button"
            variant="primary"
            fullWidth
            onClick={handleSave}
            className="min-h-12 h-12"
          >
            {editingIndex !== null ? "Simpan Perubahan" : "Tambah"}
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
