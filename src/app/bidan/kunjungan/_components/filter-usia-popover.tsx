"use client";

import React from "react";
import { FilterPopover } from "@/components/list/filter-popover";
import { DAFTAR_KATEGORI_UMUR, type KategoriUmur } from "@/lib/kategori-umur";

interface FilterUsiaPopoverProps {
  currentUsia: KategoriUmur | null;
  onSelect: (usia: string) => void;
  align?: "left" | "right";
}

export function FilterUsiaPopover({
  currentUsia,
  onSelect,
  align = "left",
}: FilterUsiaPopoverProps) {
  const selectedOption = DAFTAR_KATEGORI_UMUR.find((k) => k.id === currentUsia);
  const displayValue = selectedOption ? selectedOption.label : "Semua";
  const isFiltered = Boolean(currentUsia);

  return (
    <FilterPopover
      label="Usia"
      value={displayValue}
      isActive={isFiltered}
      align={align}
    >
      {({ close }) => (
        <div className="space-y-1 py-1">
          <div className="px-2 pb-1.5 text-xs font-semibold text-ink-2 border-b border-line">
            Pilih Kategori Usia
          </div>
          <div className="pt-1 max-h-64 overflow-y-auto space-y-0.5">
            <label
              className={`flex items-center justify-between px-2.5 py-2 rounded-lg text-xs cursor-pointer transition-colors ${
                !currentUsia
                  ? "bg-teal-50 text-teal-800 font-semibold"
                  : "text-ink hover:bg-sunken"
              }`}
            >
              <div className="flex items-center gap-2">
                <input
                  type="radio"
                  name="filter-usia-desktop"
                  value="semua"
                  checked={!currentUsia}
                  onChange={() => {
                    onSelect("semua");
                    close();
                  }}
                  className="w-4 h-4 text-teal-700 border-line focus:ring-teal-700"
                />
                <span>Semua</span>
              </div>
            </label>

            {DAFTAR_KATEGORI_UMUR.map((opt) => {
              const isSelected = opt.id === currentUsia;
              return (
                <label
                  key={opt.id}
                  className={`flex items-center justify-between px-2.5 py-2 rounded-lg text-xs cursor-pointer transition-colors ${
                    isSelected
                      ? "bg-teal-50 text-teal-800 font-semibold"
                      : "text-ink hover:bg-sunken"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="filter-usia-desktop"
                      value={opt.id}
                      checked={isSelected}
                      onChange={() => {
                        onSelect(opt.id);
                        close();
                      }}
                      className="w-4 h-4 text-teal-700 border-line focus:ring-teal-700"
                    />
                    <span>{opt.label}</span>
                  </div>
                </label>
              );
            })}
          </div>
        </div>
      )}
    </FilterPopover>
  );
}
