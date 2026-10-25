"use client";

import { Sparkles } from "lucide-react";
import { PemilihObatItem } from "./pemilih-obat-item";
import type { ActiveMedicineOption } from "./types";

interface PemilihObatListProps {
  query: string;
  isQueryEmpty: boolean;
  searchResults: ActiveMedicineOption[];
  frequentMedicines: ActiveMedicineOption[];
  allAlphabetical: ActiveMedicineOption[];
  activeIndex: number;
  selectedMedicineId?: string | null;
  listboxId: string;
  onSelect: (item: ActiveMedicineOption) => void;
  onConvertToCustom: (query: string) => void;
}

export function PemilihObatList({
  query,
  isQueryEmpty,
  searchResults,
  frequentMedicines,
  allAlphabetical,
  activeIndex,
  selectedMedicineId,
  listboxId,
  onSelect,
  onConvertToCustom,
}: PemilihObatListProps) {
  if (!isQueryEmpty && searchResults.length === 0) {
    return (
      <div className="p-4 text-center space-y-3">
        <p className="text-xs text-ink-2">
          Tidak ada obat &apos;{query}&apos; di stok.
        </p>
        <button
          type="button"
          onClick={() => onConvertToCustom(query.trim())}
          className="w-full py-2.5 px-3 text-xs font-semibold text-teal-700 bg-teal-50 hover:bg-teal-100 rounded-lg border border-teal-200 transition-colors"
        >
          Catat sebagai obat lain (tidak mengurangi stok)
        </button>
      </div>
    );
  }

  if (!isQueryEmpty) {
    return (
      <div role="listbox" id={listboxId} className="divide-y divide-line/40">
        {searchResults.map((item, idx) => (
          <PemilihObatItem
            key={item.id}
            item={item}
            query={query}
            isActive={idx === activeIndex}
            isSelected={item.id === selectedMedicineId}
            onSelect={onSelect}
          />
        ))}
      </div>
    );
  }

  return (
    <div role="listbox" id={listboxId} className="space-y-2">
      {frequentMedicines.length > 0 && (
        <div>
          <div className="px-3 py-1.5 bg-sunken/60 text-[11px] font-semibold text-ink-2 flex items-center gap-1 border-b border-line/40">
            <Sparkles size={12} className="text-teal-700" aria-hidden />
            <span>Sering Dipakai</span>
          </div>
          <div className="divide-y divide-line/40">
            {frequentMedicines.map((item, idx) => (
              <PemilihObatItem
                key={`freq-${item.id}`}
                item={item}
                query=""
                isActive={idx === activeIndex}
                isSelected={item.id === selectedMedicineId}
                onSelect={onSelect}
              />
            ))}
          </div>
        </div>
      )}

      <div>
        <div className="px-3 py-1.5 bg-sunken/60 text-[11px] font-semibold text-ink-2 flex items-center justify-between border-b border-line/40">
          <span>Semua Obat</span>
          <span className="font-normal text-[10px]">Ketik untuk mencari yang lain</span>
        </div>
        <div className="divide-y divide-line/40">
          {allAlphabetical.map((item, idx) => {
            const currentFlatIdx = frequentMedicines.length + idx;
            return (
              <PemilihObatItem
                key={`all-${item.id}`}
                item={item}
                query=""
                isActive={currentFlatIdx === activeIndex}
                isSelected={item.id === selectedMedicineId}
                onSelect={onSelect}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
