"use client";

import React from "react";
import { Check, ChevronRight } from "lucide-react";
import { presetPeriode, type PresetPeriode } from "@/lib/periode";

interface FilterPeriodeShortcutsProps {
  currentDari?: string | null;
  currentSampai?: string | null;
  defaultRange: { dari: string; sampai: string };
  onSelectShortcut: (preset: PresetPeriode) => void;
  onOpenCustom: () => void;
}

const SHORTCUTS: { id: PresetPeriode; label: string }[] = [
  { id: "hari-ini", label: "Hari ini" },
  { id: "7-hari", label: "7 hari" },
  { id: "30-hari", label: "30 hari" },
  { id: "bulan-ini", label: "Bulan ini" },
  { id: "bulan-lalu", label: "Bulan lalu" },
  { id: "3-bulan", label: "3 bulan terakhir" },
  { id: "tahun-ini", label: "Tahun ini" },
];

/**
 * Tampilan 1 Panel Periode:
 * - 6 baris pintasan radio (tinggi 44px, centang bila terpilih)
 * - Pemisah tipis
 * - 1 baris tombol "Pilih rentang tanggal" untuk berganti ke Tampilan 2
 * - Tinggi total <= 340px
 */
export function FilterPeriodeShortcuts({
  currentDari,
  currentSampai,
  defaultRange,
  onSelectShortcut,
  onOpenCustom,
}: FilterPeriodeShortcutsProps) {
  return (
    <div>
      <div className="space-y-0.5">
        {SHORTCUTS.map((sc) => {
          const range = presetPeriode(sc.id);
          const isSelected =
            (currentDari || defaultRange.dari) === range.dari &&
            (currentSampai || defaultRange.sampai) === range.sampai;

          return (
            <button
              key={sc.id}
              type="button"
              onClick={() => onSelectShortcut(sc.id)}
              className="w-full h-11 min-h-11 px-3 rounded-lg flex items-center justify-between text-xs font-medium text-ink hover:bg-sunken transition-colors cursor-pointer text-left"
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

      <div className="border-b border-line my-1.5" />

      <button
        type="button"
        onClick={onOpenCustom}
        className="w-full h-11 min-h-11 px-3 rounded-lg flex items-center justify-between text-xs font-semibold text-ink hover:bg-sunken transition-colors cursor-pointer text-left"
      >
        <span>Pilih rentang tanggal</span>
        <ChevronRight size={15} className="text-ink-2 shrink-0" aria-hidden />
      </button>
    </div>
  );
}
