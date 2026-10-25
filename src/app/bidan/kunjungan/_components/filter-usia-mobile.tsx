"use client";

import React from "react";
import { DAFTAR_KATEGORI_UMUR, type KategoriUmur } from "@/lib/kategori-umur";

interface FilterUsiaMobileProps {
  currentUsia: KategoriUmur | null;
  onSelect: (usia: string) => void;
}

export function FilterUsiaMobile({ currentUsia, onSelect }: FilterUsiaMobileProps) {
  return (
    <div className="space-y-2 pt-3 border-t border-line">
      <div className="text-xs font-semibold text-ink-2">Kategori Usia</div>
      <div className="space-y-1">
        <label
          className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs cursor-pointer border ${
            !currentUsia
              ? "bg-teal-50 border-teal-700 text-teal-800 font-semibold"
              : "bg-white border-line text-ink hover:bg-sunken"
          }`}
        >
          <div className="flex items-center gap-2">
            <input
              type="radio"
              name="filter-usia-mobile"
              value="semua"
              checked={!currentUsia}
              onChange={() => onSelect("semua")}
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
              className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs cursor-pointer border ${
                isSelected
                  ? "bg-teal-50 border-teal-700 text-teal-800 font-semibold"
                  : "bg-white border-line text-ink hover:bg-sunken"
              }`}
            >
              <div className="flex items-center gap-2">
                <input
                  type="radio"
                  name="filter-usia-mobile"
                  value={opt.id}
                  checked={isSelected}
                  onChange={() => onSelect(opt.id)}
                  className="w-4 h-4 text-teal-700 border-line focus:ring-teal-700"
                />
                <span>{opt.label}</span>
              </div>
            </label>
          );
        })}
      </div>
    </div>
  );
}
