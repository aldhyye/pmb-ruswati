"use client";

import { useId } from "react";
import { statusStok, statusKedaluwarsa } from "@/lib/stok";
import { splitHighlightObat } from "@/lib/cari-obat";
import type { ActiveMedicineOption } from "./types";

interface PemilihObatItemProps {
  item: ActiveMedicineOption;
  query: string;
  isActive?: boolean;
  isSelected?: boolean;
  onSelect: (item: ActiveMedicineOption) => void;
}

export function PemilihObatItem({
  item,
  query,
  isActive = false,
  isSelected = false,
  onSelect,
}: PemilihObatItemProps) {
  const itemId = useId();
  const isHabis = item.stokTersedia <= 0;
  const sStok = statusStok(item.stokTersedia, item.batasMinimum);
  const sExp = statusKedaluwarsa(item.kedaluwarsaTerdekat);

  const isMenipis = !isHabis && sStok === "menipis";
  const isHampir = !isHabis && sExp === "hampir";

  // Bangun aria-label deskriptif
  const labelParts = [`${item.nama}, stok ${item.stokTersedia} ${item.satuan}`];
  if (isHabis) labelParts.push("habis");
  if (isMenipis) labelParts.push("menipis");
  if (isHampir) labelParts.push("hampir kedaluwarsa");
  const ariaLabel = labelParts.join(", ");

  const parts = splitHighlightObat(item.nama, query);

  return (
    <div
      id={itemId}
      role="option"
      aria-selected={isSelected}
      aria-disabled={isHabis}
      aria-label={ariaLabel}
      onClick={() => {
        if (!isHabis) {
          onSelect(item);
        }
      }}
      className={`min-h-12 px-3 py-2 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer select-none border-b border-line/40 last:border-b-0 ${
        isHabis
          ? "bg-sunken/40 text-ink-2/60 cursor-not-allowed opacity-75"
          : isActive
            ? "bg-teal-50 text-teal-800"
            : "hover:bg-sunken/60 text-ink"
      } ${isSelected ? "font-semibold bg-teal-50/50" : ""}`}
    >
      <div className="min-w-0 flex-1">
        {/* Nama obat dengan bagian cocok ditebalkan */}
        <div className="text-sm truncate leading-snug">
          {parts.map((part, idx) =>
            part.match ? (
              <span key={idx} className="font-bold text-ink">
                {part.text}
              </span>
            ) : (
              <span key={idx} className="font-normal text-ink">
                {part.text}
              </span>
            ),
          )}
        </div>

        {/* Subtitle stok */}
        <div className="text-xs text-ink-2 tabular-nums mt-0.5">
          Stok {item.stokTersedia} {item.satuan}
        </div>
      </div>

      {/* Badge status */}
      <div className="shrink-0 flex items-center gap-1.5">
        {isHabis && (
          <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-sunken text-ink-2 border border-line">
            Habis
          </span>
        )}
        {isMenipis && (
          <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-[#FFF3DB] text-[#8A5300] border border-[#8A5300]/25">
            Menipis
          </span>
        )}
        {isHampir && (
          <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-[#FFF3DB] text-[#8A5300] border border-[#8A5300]/25">
            Hampir ED
          </span>
        )}
      </div>
    </div>
  );
}
