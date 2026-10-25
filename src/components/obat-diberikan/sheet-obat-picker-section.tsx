"use client";

import { useMemo, type RefObject } from "react";
import { Search, X } from "lucide-react";
import { cariObat } from "@/lib/cari-obat";
import { PemilihObatItem } from "./pemilih-obat-item";
import type { ActiveMedicineOption } from "./types";

interface SheetObatPickerSectionProps {
  query: string;
  onQueryChange: (q: string) => void;
  searchInputRef: RefObject<HTMLInputElement | null>;
  activeMedicines: ActiveMedicineOption[];
  frequentMedicineIds?: string[];
  selectedMedicineId?: string | null;
  onSelectMedicine: (med: ActiveMedicineOption) => void;
  onSelectCustom: () => void;
}

export function SheetObatPickerSection({
  query,
  onQueryChange,
  searchInputRef,
  activeMedicines,
  frequentMedicineIds = [],
  selectedMedicineId,
  onSelectMedicine,
  onSelectCustom,
}: SheetObatPickerSectionProps) {
  // Daftar obat sering dipakai
  const frequentMedicines = useMemo(() => {
    if (frequentMedicineIds.length === 0) return [];
    const idSet = new Set(frequentMedicineIds.slice(0, 5));
    return activeMedicines.filter((m) => idSet.has(m.id));
  }, [activeMedicines, frequentMedicineIds]);

  // Hasil pencarian
  const isQueryEmpty = !query.trim();
  const searchResults = useMemo(() => {
    if (isQueryEmpty) return [];
    return cariObat(activeMedicines, query, { limit: 50 });
  }, [activeMedicines, query, isQueryEmpty]);

  const allAlphabetical = useMemo(() => {
    if (!isQueryEmpty) return [];
    return cariObat(activeMedicines, "", { maxEmptyLimit: 30 });
  }, [activeMedicines, isQueryEmpty]);

  return (
    <div className="space-y-3">
      {/* Kolom Cari di Paling Atas */}
      <div className="relative">
        <Search
          size={18}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-2 pointer-events-none"
          aria-hidden
        />
        <input
          ref={searchInputRef}
          type="text"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Cari obat dari stok..."
          className="w-full pl-9 pr-9 py-2.5 text-base bg-card border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-12"
        />
        {query && (
          <button
            type="button"
            onClick={() => onQueryChange("")}
            aria-label="Bersihkan pencarian"
            className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-ink-2 min-h-10 min-w-10 flex items-center justify-center"
          >
            <X size={16} aria-hidden />
          </button>
        )}
      </div>

      {/* Daftar Hasil / Pilihan */}
      <div className="border border-line rounded-lg divide-y divide-line max-h-56 overflow-y-auto bg-card">
        {query.trim() && (
          <button
            type="button"
            onClick={onSelectCustom}
            className="w-full text-left p-3 hover:bg-sunken flex items-center justify-between gap-2 text-xs"
          >
            <div>
              <span className="font-semibold text-ink">Catat sebagai obat lain: </span>
              <span className="font-bold text-teal-700">&quot;{query}&quot;</span>
              <p className="text-ink-2 text-[11px] mt-0.5">Tidak mengurangi stok inventaris</p>
            </div>
          </button>
        )}

        {isQueryEmpty ? (
          <>
            {frequentMedicines.length > 0 && (
              <div className="p-2 bg-sunken/40 text-[11px] font-semibold text-ink-2 uppercase tracking-wider">
                Sering Digunakan
              </div>
            )}
            {frequentMedicines.map((item) => (
              <PemilihObatItem
                key={`freq-${item.id}`}
                item={item}
                query={query}
                isSelected={selectedMedicineId === item.id}
                isActive={false}
                onSelect={onSelectMedicine}
              />
            ))}
            <div className="p-2 bg-sunken/40 text-[11px] font-semibold text-ink-2 uppercase tracking-wider">
              Semua Obat (A-Z)
            </div>
            {allAlphabetical.map((item) => (
              <PemilihObatItem
                key={item.id}
                item={item}
                query={query}
                isSelected={selectedMedicineId === item.id}
                isActive={false}
                onSelect={onSelectMedicine}
              />
            ))}
          </>
        ) : (
          searchResults.map((item) => (
            <PemilihObatItem
              key={item.id}
              item={item}
              query={query}
              isSelected={selectedMedicineId === item.id}
              isActive={false}
              onSelect={onSelectMedicine}
            />
          ))
        )}
      </div>
    </div>
  );
}
