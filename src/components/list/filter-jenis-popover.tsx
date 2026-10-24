"use client";

import React from "react";
import { FilterPopover } from "./filter-popover";

export interface JenisOption {
  id: string;
  label: string;
  count?: number;
}

interface FilterJenisPopoverProps {
  label?: string;
  title?: string;
  options: JenisOption[];
  currentJenis: string;
  onSelect: (id: string) => void;
  align?: "left" | "right";
}

export function FilterJenisPopover({
  label = "Jenis",
  title = "Pilih Jenis Pelayanan",
  options,
  currentJenis,
  onSelect,
  align = "left",
}: FilterJenisPopoverProps) {
  const activeOption =
    options.find((opt) => opt.id.toUpperCase() === currentJenis.toUpperCase()) ||
    options[0];

  const displayValue = activeOption?.label || "Semua";
  const isFiltered = activeOption && activeOption.id !== "SEMUA" && activeOption.id !== "semua";

  return (
    <FilterPopover
      label={label}
      value={displayValue}
      isActive={Boolean(isFiltered)}
      align={align}
    >
      {({ close }) => (
        <div className="space-y-1 py-1">
          <div className="px-2 pb-1.5 text-xs font-semibold text-ink-2 border-b border-line">
            {title}
          </div>
          <div className="pt-1 max-h-64 overflow-y-auto space-y-0.5">
            {options.map((opt) => {
              const isSelected =
                opt.id.toUpperCase() === (currentJenis || "SEMUA").toUpperCase();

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
                      name="filter-jenis"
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

                  {opt.count !== undefined && (
                    <span
                      className={`text-[11px] px-2 py-0.5 rounded-full tabular-nums font-semibold ${
                        isSelected
                          ? "bg-teal-700 text-white"
                          : "bg-sunken text-ink-2"
                      }`}
                    >
                      {opt.count}
                    </span>
                  )}
                </label>
              );
            })}
          </div>
        </div>
      )}
    </FilterPopover>
  );
}
