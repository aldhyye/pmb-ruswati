"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { PemilihObat } from "./pemilih-obat";
import { validasiDanBentukItemObat } from "./validasi-obat-input";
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
  const [selectedMed, setSelectedMed] = useState<ActiveMedicineOption | null>(null);
  const [customNama, setCustomNama] = useState("");
  const [isCustom, setIsCustom] = useState(false);
  const [jumlah, setJumlah] = useState("1");
  const [aturanPakai, setAturanPakai] = useState("");
  const [builderError, setBuilderError] = useState<string | null>(null);

  const pemilihInputRef = useRef<HTMLInputElement>(null);
  const jumlahInputRef = useRef<HTMLInputElement>(null);
  const aturanPakaiInputRef = useRef<HTMLInputElement>(null);

  const [prevEditingIndex, setPrevEditingIndex] = useState(editingIndex);
  if (editingIndex !== prevEditingIndex) {
    setPrevEditingIndex(editingIndex);
    if (editingIndex !== null && editingItem) {
      if (editingItem.medicineId) {
        const found = activeMedicines.find((m) => m.id === editingItem.medicineId);
        setSelectedMed(found || null);
        setCustomNama("");
        setIsCustom(false);
        setJumlah(
          editingItem.jumlahKeluar
            ? String(editingItem.jumlahKeluar)
            : editingItem.jumlah?.replace(/[^0-9]/g, "") || "1",
        );
      } else {
        setSelectedMed(null);
        setCustomNama(editingItem.namaObat);
        setIsCustom(true);
        setJumlah(editingItem.jumlah || "1");
      }
      setAturanPakai(editingItem.aturanPakai || "");
      setBuilderError(null);
    }
  }

  useEffect(() => {
    if (editingIndex !== null) {
      jumlahInputRef.current?.focus();
      jumlahInputRef.current?.select();
    }
  }, [editingIndex]);

  const handleSelectMedicine = (med: ActiveMedicineOption) => {
    setSelectedMed(med);
    setCustomNama("");
    setIsCustom(false);
    setBuilderError(null);
    if (!jumlah || jumlah === "0") setJumlah("1");
    setTimeout(() => {
      jumlahInputRef.current?.focus();
      jumlahInputRef.current?.select();
    }, 50);
  };

  const handleConvertToCustom = (nama: string) => {
    setSelectedMed(null);
    setCustomNama(nama);
    setIsCustom(true);
    setBuilderError(null);
    setTimeout(() => {
      jumlahInputRef.current?.focus();
      jumlahInputRef.current?.select();
    }, 50);
  };

  const handleReset = () => {
    setSelectedMed(null);
    setCustomNama("");
    setIsCustom(false);
    setJumlah("1");
    setAturanPakai("");
    setBuilderError(null);
    onCancelEdit?.();
    setTimeout(() => {
      pemilihInputRef.current?.focus();
    }, 50);
  };

  const handleSubmit = () => {
    setBuilderError(null);
    const res = validasiDanBentukItemObat({
      selectedMed,
      customNama,
      jumlah,
      aturanPakai,
      existingItems,
      editingIndex,
    });

    if (!res.success) {
      setBuilderError(res.error);
      if (!selectedMed && !customNama.trim()) {
        pemilihInputRef.current?.focus();
      } else {
        jumlahInputRef.current?.focus();
      }
      return;
    }

    if (editingIndex !== null) {
      onUpdate(editingIndex, res.item);
    } else {
      onAdd(res.item);
    }
    handleReset();
  };

  const handleKeyDownEnter = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSubmit();
    }
  };

  const currentDisplayValue = selectedMed ? selectedMed.nama : customNama;

  return (
    <div className="hidden md:block space-y-1.5">
      {/* Satu Baris Penyusun Setinggi 48px (h-12) */}
      <div className="flex items-center gap-3">
        {/* 1. Pemilih Obat Fleksibel, min 240px */}
        <div className="flex-1 min-w-[240px]">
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

        {/* 2. Jumlah 96px (w-24) dengan Satuan Teks Kecil DI LUAR Isian */}
        <div className="flex items-center gap-2 shrink-0">
          <input
            ref={jumlahInputRef}
            type="text"
            inputMode={selectedMed ? "numeric" : "text"}
            value={jumlah}
            onChange={(e) => setJumlah(e.target.value)}
            onKeyDown={handleKeyDownEnter}
            placeholder="Jumlah"
            aria-label="Jumlah obat"
            className="w-24 h-12 px-3 text-center bg-card border border-line rounded-lg text-sm text-ink tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
          />
          <span className="text-xs text-ink-2 font-medium min-w-10 max-w-24 truncate">
            {selectedMed ? selectedMed.satuan : isCustom ? "dosis" : ""}
          </span>
        </div>

        {/* 3. Aturan Pakai Fleksibel, Opsional */}
        <div className="flex-1 min-w-[160px]">
          <input
            ref={aturanPakaiInputRef}
            type="text"
            value={aturanPakai}
            onChange={(e) => setAturanPakai(e.target.value)}
            onKeyDown={handleKeyDownEnter}
            placeholder="Aturan pakai (opsional, mis. 3x1 sesudah makan)"
            aria-label="Aturan pakai obat"
            className="w-full h-12 px-3.5 bg-card border border-line rounded-lg text-sm text-ink placeholder:text-ink-2/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
          />
        </div>

        {/* 4. Tombol Tambah / Simpan */}
        <div className="flex items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="primary"
            onClick={handleSubmit}
            className="h-12 min-h-12 px-5"
          >
            {editingIndex !== null ? "Simpan" : "Tambah"}
          </Button>
          {editingIndex !== null && (
            <Button
              type="button"
              variant="ghost"
              onClick={handleReset}
              className="h-12 min-h-12 px-3"
            >
              Batal
            </Button>
          )}
        </div>
      </div>

      {/* Keterangan Stok Tersedia atau Pesan Error Satu Baris di Bawah Penyusun */}
      <div className="min-h-5 flex items-center justify-between text-xs">
        {selectedMed && !builderError && (
          <p className="text-ink-2">
            Stok tersedia:{" "}
            <span className="font-semibold text-ink">
              {selectedMed.stokTersedia} {selectedMed.satuan}
            </span>
          </p>
        )}
        {isCustom && !builderError && (
          <p className="text-ink-2 italic">
            Mencatat sebagai obat lain (tidak mengurangi stok inventaris).
          </p>
        )}
        {builderError && (
          <p className="text-danger font-medium" role="alert">
            {builderError}
          </p>
        )}
      </div>
    </div>
  );
}
