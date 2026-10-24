"use client";

import React, { useState } from "react";
import { FilterPopover } from "./filter-popover";
import {
  presetPeriode,
  type PresetPeriode,
} from "@/lib/periode";
import { formatLabelPeriode } from "@/lib/periode-label";

interface FilterPeriodePopoverProps {
  currentDari?: string | null;
  currentSampai?: string | null;
  defaultPreset?: PresetPeriode;
  onApply: (dari?: string, sampai?: string) => void;
  align?: "left" | "right";
}

const SHORTCUTS: { id: PresetPeriode; label: string }[] = [
  { id: "hari-ini", label: "Hari ini" },
  { id: "7-hari", label: "7 hari" },
  { id: "30-hari", label: "30 hari" },
  { id: "bulan-ini", label: "Bulan ini" },
  { id: "bulan-lalu", label: "Bulan lalu" },
  { id: "tahun-ini", label: "Tahun ini" },
];

export function FilterPeriodePopover({
  currentDari,
  currentSampai,
  defaultPreset = "hari-ini",
  onApply,
  align = "left",
}: FilterPeriodePopoverProps) {
  const [localDari, setLocalDari] = useState(currentDari || "");
  const [localSampai, setLocalSampai] = useState(currentSampai || "");

  const displayLabel = formatLabelPeriode(
    currentDari,
    currentSampai,
    defaultPreset,
  );

  // Cek apakah berbeda dari preset bawaan
  const defaultRange = presetPeriode(defaultPreset);
  const isCustomOrNonDefault =
    Boolean(currentDari || currentSampai) &&
    (currentDari !== defaultRange.dari || currentSampai !== defaultRange.sampai);

  const handleShortcutClick = (preset: PresetPeriode, close: () => void) => {
    const range = presetPeriode(preset);
    setLocalDari(range.dari);
    setLocalSampai(range.sampai);
    onApply(range.dari, range.sampai);
    close();
  };

  const handleApply = (close: () => void) => {
    onApply(localDari || undefined, localSampai || undefined);
    close();
  };

  return (
    <FilterPopover
      label="Periode"
      value={displayLabel}
      isActive={isCustomOrNonDefault}
      align={align}
    >
      {({ close }) => (
        <div className="space-y-3 py-1">
          <div className="px-1 text-xs font-semibold text-ink-2 border-b border-line pb-1.5">
            Pintasan Periode
          </div>

          {/* Grid Tombol Pintasan */}
          <div className="grid grid-cols-3 gap-1.5">
            {SHORTCUTS.map((sc) => {
              const range = presetPeriode(sc.id);
              const isSelected =
                (currentDari || defaultRange.dari) === range.dari &&
                (currentSampai || defaultRange.sampai) === range.sampai;

              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => handleShortcutClick(sc.id, close)}
                  className={`py-1.5 px-2 text-xs rounded-md border text-center transition-colors ${
                    isSelected
                      ? "bg-teal-700 text-white border-teal-700 font-semibold"
                      : "bg-white text-ink border-line hover:bg-sunken"
                  }`}
                >
                  {sc.label}
                </button>
              );
            })}
          </div>

          {/* Rentang Kustom */}
          <div className="space-y-2 pt-2 border-t border-line">
            <span className="text-[11px] font-semibold text-ink-2 block">
              Rentang Tanggal Kustom
            </span>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label
                  htmlFor="popover-dari"
                  className="block text-[10px] font-medium text-ink-2 mb-1"
                >
                  Dari
                </label>
                <input
                  id="popover-dari"
                  type="date"
                  value={localDari}
                  onChange={(e) => setLocalDari(e.target.value)}
                  className="w-full h-8 px-2 text-xs rounded border border-line bg-card text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
                />
              </div>

              <div>
                <label
                  htmlFor="popover-sampai"
                  className="block text-[10px] font-medium text-ink-2 mb-1"
                >
                  Sampai
                </label>
                <input
                  id="popover-sampai"
                  type="date"
                  value={localSampai}
                  onChange={(e) => setLocalSampai(e.target.value)}
                  className="w-full h-8 px-2 text-xs rounded border border-line bg-card text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => handleApply(close)}
                className="w-full h-8 px-3 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
              >
                Terapkan
              </button>
            </div>
          </div>
        </div>
      )}
    </FilterPopover>
  );
}
