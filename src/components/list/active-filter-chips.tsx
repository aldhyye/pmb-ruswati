"use client";

import React from "react";
import { X, RotateCcw } from "lucide-react";

export interface ActiveChipItem {
  key: string;
  label: string;
  onRemove: () => void;
}

interface ActiveFilterChipsProps {
  chips: ActiveChipItem[];
  onReset: () => void;
  className?: string;
}

export function ActiveFilterChips({
  chips,
  onReset,
  className = "",
}: ActiveFilterChipsProps) {
  if (chips.length === 0) return null;

  return (
    <div className={`flex flex-wrap items-center gap-2 pt-1 ${className}`}>
      {chips.map((chip) => (
        <span
          key={chip.key}
          className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full bg-sunken border border-line text-xs text-ink font-medium select-none"
        >
          <span>{chip.label}</span>
          <button
            type="button"
            onClick={chip.onRemove}
            aria-label={`Hapus filter ${chip.label}`}
            className="p-0.5 rounded-full text-ink-2 hover:text-ink hover:bg-line transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-teal-700"
          >
            <X size={12} aria-hidden />
          </button>
        </span>
      ))}

      <button
        type="button"
        onClick={onReset}
        className="inline-flex items-center gap-1 text-xs font-semibold text-danger hover:underline p-1 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-danger rounded"
      >
        <RotateCcw size={12} aria-hidden />
        <span>Atur ulang</span>
      </button>
    </div>
  );
}
