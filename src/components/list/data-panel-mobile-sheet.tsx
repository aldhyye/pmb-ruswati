"use client";

import React, { useState } from "react";
import { SlidersHorizontal, RotateCcw } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { presetPeriode, type PresetPeriode } from "@/lib/periode";
import type { JenisOption } from "./filter-jenis-popover";

interface DataPanelMobileSheetProps {
  activeCount: number;
  jenisLabel?: string;
  jenisOptions?: JenisOption[];
  currentJenis?: string;
  onSelectJenis?: (id: string) => void;
  currentDari?: string | null;
  currentSampai?: string | null;
  defaultPreset?: PresetPeriode;
  onApplyPeriode?: (dari?: string, sampai?: string) => void;
  onResetAll?: () => void;
  extraFilters?: React.ReactNode;
}

const SHORTCUTS: { id: PresetPeriode; label: string }[] = [
  { id: "hari-ini", label: "Hari ini" },
  { id: "7-hari", label: "7 hari" },
  { id: "30-hari", label: "30 hari" },
  { id: "bulan-ini", label: "Bulan ini" },
  { id: "bulan-lalu", label: "Bulan lalu" },
  { id: "tahun-ini", label: "Tahun ini" },
];

export function DataPanelMobileSheet({
  activeCount,
  jenisLabel = "Jenis Pelayanan",
  jenisOptions,
  currentJenis,
  onSelectJenis,
  currentDari,
  currentSampai,
  defaultPreset = "hari-ini",
  onApplyPeriode,
  onResetAll,
  extraFilters,
}: DataPanelMobileSheetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [tempJenis, setTempJenis] = useState(currentJenis || "SEMUA");
  const [tempDari, setTempDari] = useState(currentDari || "");
  const [tempSampai, setTempSampai] = useState(currentSampai || "");

  const handleOpen = () => {
    setTempJenis(currentJenis || "SEMUA");
    if (!currentDari && !currentSampai && defaultPreset) {
      const def = presetPeriode(defaultPreset);
      setTempDari(def.dari);
      setTempSampai(def.sampai);
    } else {
      setTempDari(currentDari || "");
      setTempSampai(currentSampai || "");
    }
    setIsOpen(true);
  };

  const handleApply = () => {
    if (onSelectJenis && tempJenis !== currentJenis) {
      onSelectJenis(tempJenis);
    }
    if (onApplyPeriode) {
      onApplyPeriode(tempDari || undefined, tempSampai || undefined);
    }
    setIsOpen(false);
  };

  const handleReset = () => {
    if (onResetAll) {
      onResetAll();
    }
    setIsOpen(false);
  };

  return (
    <>
      <button
        type="button"
        id="mobile-filter-btn"
        onClick={handleOpen}
        aria-label={`Buka filter (${activeCount} aktif)`}
        className="inline-flex sm:hidden items-center justify-center gap-1.5 h-10 px-3 rounded-lg border border-line bg-card text-xs font-semibold text-ink hover:bg-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 shrink-0 min-h-10"
      >
        <SlidersHorizontal size={15} aria-hidden />
        <span className="sr-only sm:not-sr-only">Filter</span>
        {activeCount > 0 && (
          <span className="w-5 h-5 flex items-center justify-center rounded-full bg-teal-700 text-white text-[11px] font-bold tabular-nums">
            {activeCount}
          </span>
        )}
      </button>

      <Dialog
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title="Filter Data"
        description="Sesuaikan filter pencarian dan periode data."
      >
        <div className="space-y-4 max-h-[85dvh] overflow-y-auto pr-1">
          {/* Pilihan Jenis */}
          {jenisOptions && jenisOptions.length > 0 && (
            <div className="space-y-2">
              <span className="text-xs font-semibold text-ink-2 block">
                {jenisLabel}
              </span>
              <div className="space-y-1">
                {jenisOptions.map((opt) => (
                  <label
                    key={opt.id}
                    className={`flex items-center justify-between p-2 rounded-lg text-xs cursor-pointer border ${
                      tempJenis.toUpperCase() === opt.id.toUpperCase()
                        ? "bg-teal-50 border-teal-700 font-semibold text-teal-800"
                        : "border-line bg-card text-ink"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="sheet-jenis"
                        checked={tempJenis.toUpperCase() === opt.id.toUpperCase()}
                        onChange={() => setTempJenis(opt.id)}
                        className="w-4 h-4 text-teal-700 border-line"
                      />
                      <span>{opt.label}</span>
                    </div>
                    {opt.count !== undefined && (
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-sunken text-ink-2 font-semibold">
                        {opt.count}
                      </span>
                    )}
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Pilihan Periode */}
          {onApplyPeriode && (
            <div className="space-y-2.5 pt-2 border-t border-line">
              <span className="text-xs font-semibold text-ink-2 block">
                Pintasan Periode
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {SHORTCUTS.map((sc) => {
                  const range = presetPeriode(sc.id);
                  const isSelected =
                    tempDari === range.dari && tempSampai === range.sampai;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => {
                        setTempDari(range.dari);
                        setTempSampai(range.sampai);
                      }}
                      className={`py-1.5 px-2 text-xs rounded-md border text-center ${
                        isSelected
                          ? "bg-teal-700 text-white border-teal-700 font-semibold"
                          : "bg-white text-ink border-line"
                      }`}
                    >
                      {sc.label}
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2 pt-1">
                <div>
                  <label className="block text-xs font-medium text-ink-2 mb-1">
                    Dari Tanggal
                  </label>
                  <input
                    type="date"
                    value={tempDari}
                    onChange={(e) => setTempDari(e.target.value)}
                    className="w-full min-w-0 h-10 px-3 text-base rounded-lg border border-line bg-card text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink-2 mb-1">
                    Sampai Tanggal
                  </label>
                  <input
                    type="date"
                    value={tempSampai}
                    onChange={(e) => setTempSampai(e.target.value)}
                    className="w-full min-w-0 h-10 px-3 text-base rounded-lg border border-line bg-card text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Filter Tambahan */}
          {extraFilters}
        </div>

        {/* Footer Sheet */}
        <div className="flex items-center justify-between gap-3 pt-4 border-t border-line mt-3">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-danger hover:underline"
          >
            <RotateCcw size={13} aria-hidden />
            <span>Atur ulang</span>
          </button>

          <button
            type="button"
            onClick={handleApply}
            className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-teal-700 text-white hover:bg-teal-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-12 flex items-center justify-center"
          >
            Terapkan
          </button>
        </div>
      </Dialog>
    </>
  );
}
