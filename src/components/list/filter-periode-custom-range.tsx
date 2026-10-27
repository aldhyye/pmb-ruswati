"use client";

import React, { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { DateField } from "@/components/DateField";

interface FilterPeriodeCustomRangeProps {
  initialDari?: string;
  initialSampai?: string;
  onBackToShortcuts: () => void;
  onApply: (dari?: string, sampai?: string) => void;
  onClose: () => void;
}

/**
 * Tampilan 2 Panel Periode:
 * - Tombol teks "← Pintasan" di atas untuk kembali ke Tampilan 1
 * - Dua input Dari dan Sampai bertumpuk (tinggi 40px, label kecil, font 16px)
 * - Baris pesan error bila Dari > Sampai
 * - Tombol "Terapkan" (primary) dan "Atur ulang" (ghost)
 * - Tinggi total <= 280px
 */
export function FilterPeriodeCustomRange({
  initialDari = "",
  initialSampai = "",
  onBackToShortcuts,
  onApply,
  onClose,
}: FilterPeriodeCustomRangeProps) {
  const [localDari, setLocalDari] = useState(initialDari);
  const [localSampai, setLocalSampai] = useState(initialSampai);
  const [errorMsg, setErrorMsg] = useState("");

  const handleApply = () => {
    if (localDari && localSampai && localDari > localSampai) {
      setErrorMsg("Tanggal Dari tidak boleh melebihi Sampai.");
      return;
    }
    setErrorMsg("");
    onApply(localDari || undefined, localSampai || undefined);
    onClose();
  };

  const handleReset = () => {
    setLocalDari("");
    setLocalSampai("");
    setErrorMsg("");
    onApply(undefined, undefined);
    onClose();
  };

  return (
    <div className="space-y-2.5">
      {/* Header Tombol Kembali ke Pintasan */}
      <button
        type="button"
        onClick={onBackToShortcuts}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded py-1 px-1 -ml-1 cursor-pointer"
      >
        <ArrowLeft size={14} aria-hidden />
        <span>Pintasan</span>
      </button>

      {/* Input Dari & Sampai Bertumpuk (40px, font 16px) */}
      <div className="space-y-2">
        <DateField
          id="filter-periode-dari"
          label="Dari"
          value={localDari}
          onChange={(e) => {
            setLocalDari(e.target.value);
            setErrorMsg("");
          }}
          className="min-h-10 text-sm"
        />

        <DateField
          id="filter-periode-sampai"
          label="Sampai"
          value={localSampai}
          onChange={(e) => {
            setLocalSampai(e.target.value);
            setErrorMsg("");
          }}
          className="min-h-10 text-sm"
        />
      </div>

      {/* Pesan Error */}
      {errorMsg ? (
        <p className="text-[11px] text-danger font-medium leading-tight">
          {errorMsg}
        </p>
      ) : null}

      {/* Tombol Aksi: Terapkan (primary) & Atur ulang (ghost) */}
      <div className="space-y-1.5 pt-0.5">
        <button
          type="button"
          onClick={handleApply}
          className="w-full h-10 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 cursor-pointer"
        >
          Terapkan
        </button>
        <button
          type="button"
          onClick={handleReset}
          className="w-full h-9 rounded-lg text-ink-2 hover:text-ink hover:bg-sunken text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 cursor-pointer"
        >
          Atur ulang
        </button>
      </div>
    </div>
  );
}
