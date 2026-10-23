import React from "react";

interface ValueTileProps {
  label: string;
  value: React.ReactNode;
  unit?: string;
  icon?: React.ReactNode;
  subtext?: string;
  className?: string;
}

/**
 * ValueTile: ringkasan metrik klinis
 * - Label kecil di atas
 * - Nilai/angka besar di tengah
 * - Satuan/subteks di bawah atau samping
 */
export function ValueTile({
  label,
  value,
  unit,
  icon,
  subtext,
  className = "",
}: ValueTileProps) {
  return (
    <div
      className={`bg-sunken/50 border border-line rounded-md p-3 sm:p-4 flex flex-col justify-between ${className}`}
    >
      <div className="flex items-center justify-between gap-2 mb-1">
        <span className="text-xs font-medium text-ink-2 leading-tight">
          {label}
        </span>
        {icon && <span className="text-teal-700 shrink-0" aria-hidden>{icon}</span>}
      </div>

      <div className="flex items-baseline gap-1 mt-1">
        <span className="text-xl sm:text-2xl font-semibold text-ink tabular-nums leading-none">
          {value}
        </span>
        {unit && (
          <span className="text-xs font-medium text-ink-2">
            {unit}
          </span>
        )}
      </div>

      {subtext && (
        <p className="text-[11px] text-ink-2 mt-1.5 leading-tight">
          {subtext}
        </p>
      )}
    </div>
  );
}
