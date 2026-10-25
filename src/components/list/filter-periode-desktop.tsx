"use client";

import React, { useState } from "react";
import { Check } from "lucide-react";
import { presetPeriode, type PresetPeriode } from "@/lib/periode";

interface FilterPeriodeDesktopProps {
  currentDari?: string | null;
  currentSampai?: string | null;
  defaultRange: { dari: string; sampai: string };
  onSelectShortcut: (preset: PresetPeriode) => void;
  onApply: (dari?: string, sampai?: string) => void;
  onClose: () => void;
}

const SHORTCUTS: { id: PresetPeriode; label: string }[] = [
  { id: "hari-ini", label: "Hari ini" },
  { id: "7-hari", label: "7 hari" },
  { id: "30-hari", label: "30 hari" },
  { id: "bulan-ini", label: "Bulan ini" },
  { id: "bulan-lalu", label: "Bulan lalu" },
  { id: "tahun-ini", label: "Tahun ini" },
];

/**
 * Tampilan Dua Kolom Panel Periode pada Layar Lebar (>= 768px):
 * - Kiri (200px): 6 pintasan setinggi 40px, yang aktif bertanda centang, klik langsung terapkan.
 * - Kanan: Judul "Rentang tanggal" (ditandai jika kustom aktif), input Dari & Sampai 40px bertumpuk,
 *   baris error, tombol Terapkan (primary, w-full) & Atur ulang (ghost).
 * - Tinggi total <= 300px.
 */
export function FilterPeriodeDesktop({
  currentDari,
  currentSampai,
  defaultRange,
  onSelectShortcut,
  onApply,
  onClose,
}: FilterPeriodeDesktopProps) {
  const [localDari, setLocalDari] = useState(currentDari || "");
  const [localSampai, setLocalSampai] = useState(currentSampai || "");
  const [errorMsg, setErrorMsg] = useState("");

  // Cek apakah rentang saat ini cocok dengan salah satu pintasan
  let matchedPreset: PresetPeriode | null = null;
  for (const sc of SHORTCUTS) {
    const r = presetPeriode(sc.id);
    if (
      (currentDari || defaultRange.dari) === r.dari &&
      (currentSampai || defaultRange.sampai) === r.sampai
    ) {
      matchedPreset = sc.id;
      break;
    }
  }

  const isCustomActive = Boolean(currentDari || currentSampai) && !matchedPreset;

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
    <div className="flex divide-x divide-line h-[252px]">
      {/* Kolom Kiri: 200px, 6 pintasan setinggi 40px */}
      <div className="w-[200px] shrink-0 pr-3 flex flex-col justify-between">
        <div className="space-y-0.5">
          {SHORTCUTS.map((sc) => {
            const isSelected = matchedPreset === sc.id;

            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => onSelectShortcut(sc.id)}
                className={`w-full h-10 min-h-10 px-2.5 rounded-lg flex items-center justify-between text-xs transition-colors cursor-pointer text-left ${
                  isSelected
                    ? "bg-teal-50 text-teal-800 font-semibold"
                    : "text-ink font-medium hover:bg-sunken"
                }`}
              >
                <span>{sc.label}</span>
                {isSelected && (
                  <Check
                    size={16}
                    className="text-teal-700 shrink-0"
                    aria-hidden
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Kolom Kanan: Rentang Tanggal Bertumpuk */}
      <div className="flex-1 pl-3 min-w-0 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-semibold text-ink">Rentang tanggal</span>
            {isCustomActive && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-teal-800 bg-teal-50 px-1.5 py-0.5 rounded border border-teal-200">
                <Check size={11} aria-hidden />
                Aktif
              </span>
            )}
          </div>

          <div className="space-y-1.5">
            <div>
              <label
                htmlFor="desktop-periode-dari"
                className="block text-[11px] font-medium text-ink-2 mb-0.5"
              >
                Dari
              </label>
              <input
                id="desktop-periode-dari"
                type="date"
                value={localDari}
                onChange={(e) => {
                  setLocalDari(e.target.value);
                  setErrorMsg("");
                }}
                className="w-full min-w-0 h-10 px-2.5 text-base rounded-lg border border-line bg-card text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
              />
            </div>

            <div>
              <label
                htmlFor="desktop-periode-sampai"
                className="block text-[11px] font-medium text-ink-2 mb-0.5"
              >
                Sampai
              </label>
              <input
                id="desktop-periode-sampai"
                type="date"
                value={localSampai}
                onChange={(e) => {
                  setLocalSampai(e.target.value);
                  setErrorMsg("");
                }}
                className="w-full min-w-0 h-10 px-2.5 text-base rounded-lg border border-line bg-card text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
              />
            </div>
          </div>

          {/* Satu baris pesan error */}
          <div className="min-h-4 mt-1">
            {errorMsg ? (
              <p className="text-[11px] text-danger font-medium leading-tight truncate">
                {errorMsg}
              </p>
            ) : null}
          </div>
        </div>

        {/* Tombol Terapkan (primary) & Atur ulang (ghost) */}
        <div className="space-y-1 pt-1">
          <button
            type="button"
            onClick={handleApply}
            className="w-full h-9 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 cursor-pointer"
          >
            Terapkan
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="w-full h-8 rounded-lg text-ink-2 hover:text-ink hover:bg-sunken text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 cursor-pointer"
          >
            Atur ulang
          </button>
        </div>
      </div>
    </div>
  );
}
