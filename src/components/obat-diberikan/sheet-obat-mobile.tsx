"use client";

import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X, Check } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SheetObatPickerSection } from "./sheet-obat-picker-section";
import { validasiDanBentukItemObat } from "./validasi-obat-input";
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
  const [query, setQuery] = useState("");
  const [selectedMed, setSelectedMed] = useState<ActiveMedicineOption | null>(null);
  const [customNama, setCustomNama] = useState("");
  const [isCustom, setIsCustom] = useState(false);
  const [jumlah, setJumlah] = useState("1");
  const [satuanCustom, setSatuanCustom] = useState("");
  const [aturanPakai, setAturanPakai] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);

  const [prevOpen, setPrevOpen] = useState(isOpen);
  const [prevInitialItem, setPrevInitialItem] = useState(initialItem);
  if (isOpen !== prevOpen || initialItem !== prevInitialItem) {
    setPrevOpen(isOpen);
    setPrevInitialItem(initialItem);
    if (isOpen) {
      if (initialItem) {
        if (initialItem.medicineId) {
          const found = activeMedicines.find((m) => m.id === initialItem.medicineId);
          setSelectedMed(found || null);
          setCustomNama("");
          setIsCustom(false);
          setSatuanCustom("");
          setJumlah(
            initialItem.jumlahKeluar
              ? String(initialItem.jumlahKeluar)
              : initialItem.jumlah?.replace(/[^0-9]/g, "") || "1",
          );
        } else {
          setSelectedMed(null);
          setCustomNama(initialItem.namaObat);
          setIsCustom(true);
          setSatuanCustom(initialItem.satuan || "");
          setJumlah(initialItem.jumlah?.split(/\s+/)[0] || "1");
        }
        setAturanPakai(initialItem.aturanPakai || "");
      } else {
        setSelectedMed(null);
        setCustomNama("");
        setIsCustom(false);
        setSatuanCustom("");
        setJumlah("1");
        setAturanPakai("");
      }
      setQuery("");
      setErrorMsg(null);
    }
  }

  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const timer = setTimeout(() => {
      searchInputRef.current?.focus();
    }, 50);

    return () => {
      document.body.style.overflow = originalOverflow;
      clearTimeout(timer);
    };
  }, [isOpen]);

  if (!isOpen || typeof document === "undefined") {
    return null;
  }

  const handleSelectMed = (med: ActiveMedicineOption) => {
    if (med.stokTersedia <= 0) return;
    setSelectedMed(med);
    setCustomNama("");
    setIsCustom(false);
    setSatuanCustom("");
    setQuery("");
    setErrorMsg(null);
    if (!jumlah || jumlah === "0") setJumlah("1");
  };

  const handleSelectCustom = () => {
    if (!query.trim()) return;
    setSelectedMed(null);
    setCustomNama(query.trim());
    setIsCustom(true);
    setSatuanCustom("");
    setErrorMsg(null);
  };

  const handleSave = () => {
    setErrorMsg(null);
    const res = validasiDanBentukItemObat({
      selectedMed,
      customNama,
      jumlah,
      satuan: isCustom ? satuanCustom : selectedMed?.satuan,
      aturanPakai,
      existingItems,
      editingIndex,
    });

    if (!res.success) {
      setErrorMsg(res.error);
      return;
    }

    onSubmit(res.item, editingIndex);
    onClose();
  };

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
                      ? `Stok tersedia: ${selectedMed.stokTersedia} ${selectedMed.satuan}`
                      : "Obat lain (tidak mengurangi stok)"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedMed(null);
                  setCustomNama("");
                  setIsCustom(false);
                }}
                className="text-xs font-semibold text-danger hover:underline min-h-10 min-w-10 flex items-center justify-center"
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

          {/* Kolom Jumlah & Aturan Pakai */}
          <div className="space-y-3 pt-1">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1.5">
                Jumlah <span className="text-danger">*</span>
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  inputMode={selectedMed ? "numeric" : "text"}
                  value={jumlah}
                  onChange={(e) => setJumlah(e.target.value)}
                  placeholder="Jumlah"
                  aria-label="Jumlah obat"
                  className="w-24 h-12 px-3 text-center bg-card border border-line rounded-lg text-sm text-ink tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 shrink-0"
                />
                {selectedMed ? (
                  <span className="text-xs text-ink-2 font-medium truncate">
                    {selectedMed.satuan}
                  </span>
                ) : isCustom ? (
                  <input
                    type="text"
                    value={satuanCustom}
                    onChange={(e) => setSatuanCustom(e.target.value)}
                    placeholder="Satuan (mis. tube, ml)"
                    maxLength={20}
                    aria-label="Satuan obat"
                    className="flex-1 h-12 px-3 bg-card border border-line rounded-lg text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
                  />
                ) : null}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1.5">
                Aturan pakai (opsional)
              </label>
              <input
                type="text"
                value={aturanPakai}
                onChange={(e) => setAturanPakai(e.target.value)}
                placeholder="mis. 3x1 sesudah makan"
                className="w-full h-12 px-3.5 bg-card border border-line rounded-lg text-sm text-ink placeholder:text-ink-2/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
              />
            </div>

            {errorMsg && (
              <p className="text-xs text-danger font-medium" role="alert">
                {errorMsg}
              </p>
            )}
          </div>
        </div>

        {/* Footer Tombol Tambah di Dasar Sheet */}
        <div className="p-4 border-t border-line bg-paper/40 shrink-0">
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
