"use client";

import { useState, useRef, useEffect, useId, useMemo } from "react";
import { ChevronDown, Sparkles } from "lucide-react";
import { cariObat } from "@/lib/cari-obat";
import { PemilihObatItem } from "./pemilih-obat-item";
import { PemilihObatPopover } from "./pemilih-obat-popover";
import { PemilihObatSheet } from "./pemilih-obat-sheet";
import type { PemilihObatProps, ActiveMedicineOption } from "./types";

export function PemilihObat({
  id,
  value = "",
  selectedMedicineId,
  activeMedicines,
  frequentMedicineIds = [],
  placeholder = "Ketik atau pilih obat...",
  disabled = false,
  onSelectMedicine,
  onConvertToCustom,
}: PemilihObatProps) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const listboxId = `${inputId}-listbox`;

  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState(value);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [isMobile, setIsMobile] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Deteksi ukuran layar HP (< 640px)
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 640);
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // Sinkronkan nilai query dengan prop value jika berubah dari luar
  const [prevValue, setPrevValue] = useState(value);
  if (value !== prevValue) {
    setPrevValue(value);
    setQuery(value);
  }

  // Daftar obat sering dipakai (maks 5)
  const frequentMedicines = useMemo(() => {
    if (frequentMedicineIds.length === 0) return [];
    const idSet = new Set(frequentMedicineIds.slice(0, 5));
    return activeMedicines.filter((m) => idSet.has(m.id));
  }, [activeMedicines, frequentMedicineIds]);

  // Hasil pencarian atau daftar saat tanpa ketikan
  const isQueryEmpty = !query.trim();
  const searchResults = useMemo(() => {
    if (isQueryEmpty) return [];
    return cariObat(activeMedicines, query, { limit: isMobile ? 50 : 8 });
  }, [activeMedicines, query, isQueryEmpty, isMobile]);

  const allAlphabetical = useMemo(() => {
    if (!isQueryEmpty) return [];
    return cariObat(activeMedicines, "", { maxEmptyLimit: 50 });
  }, [activeMedicines, isQueryEmpty]);

  // Daftar item saat ini untuk navigasi keyboard
  const flatSelectableItems = useMemo(() => {
    if (!isQueryEmpty) return searchResults;
    return [...frequentMedicines, ...allAlphabetical];
  }, [isQueryEmpty, searchResults, frequentMedicines, allAlphabetical]);

  const handleOpen = () => {
    if (disabled) return;
    setIsOpen(true);
    setActiveIndex(-1);
  };

  const handleClose = () => {
    setIsOpen(false);
    setActiveIndex(-1);
    setQuery(value); // kembalikan ke nilai terakhir jika tidak memilih
  };

  const handleSelect = (item: ActiveMedicineOption) => {
    if (item.stokTersedia <= 0) return;
    setQuery(item.nama);
    setIsOpen(false);
    setActiveIndex(-1);
    onSelectMedicine(item);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen) {
      if (e.key === "ArrowDown" || e.key === "Enter") {
        e.preventDefault();
        handleOpen();
      }
      return;
    }

    if (flatSelectableItems.length === 0) {
      if (e.key === "Escape") handleClose();
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % flatSelectableItems.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        prev <= 0 ? flatSelectableItems.length - 1 : prev - 1,
      );
    } else if (e.key === "Home") {
      e.preventDefault();
      setActiveIndex(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActiveIndex(flatSelectableItems.length - 1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (activeIndex >= 0 && activeIndex < flatSelectableItems.length) {
        handleSelect(flatSelectableItems[activeIndex]);
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      handleClose();
    }
  };

  // Render konten daftar (dipakai baik di Popover desktop maupun Sheet mobile)
  const renderListContent = () => {
    if (!isQueryEmpty && searchResults.length === 0) {
      return (
        <div className="p-4 text-center space-y-3">
          <p className="text-xs text-ink-2">
            Tidak ada obat &apos;{query}&apos; di stok.
          </p>
          <button
            type="button"
            onClick={() => {
              const q = query.trim();
              setIsOpen(false);
              onConvertToCustom(q);
            }}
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
              onSelect={handleSelect}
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
                  onSelect={handleSelect}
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
                  onSelect={handleSelect}
                />
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative">
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          role="combobox"
          aria-expanded={isOpen}
          aria-controls={listboxId}
          aria-autocomplete="list"
          value={query}
          placeholder={placeholder}
          disabled={disabled}
          autoComplete="off"
          onClick={() => {
            if (isMobile) {
              setIsOpen(true);
            } else {
              handleOpen();
            }
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!isOpen) setIsOpen(true);
            setActiveIndex(-1);
          }}
          onKeyDown={handleKeyDown}
          className="w-full pl-3 pr-9 py-2 text-base bg-card border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-12"
        />
        <button
          type="button"
          tabIndex={-1}
          aria-label="Buka pilihan obat"
          onClick={() => {
            if (isOpen) handleClose();
            else handleOpen();
          }}
          className="absolute right-1 top-1/2 -translate-y-1/2 p-2 text-ink-2 hover:text-ink min-h-10 min-w-10 flex items-center justify-center rounded-md"
        >
          <ChevronDown
            size={16}
            className={`transition-transform duration-150 ${isOpen ? "rotate-180" : ""}`}
            aria-hidden
          />
        </button>
      </div>

      {/* Tampilan Desktop: Popover via Portal */}
      {!isMobile && (
        <PemilihObatPopover
          isOpen={isOpen}
          anchorRef={containerRef}
          onClose={handleClose}
        >
          {renderListContent()}
        </PemilihObatPopover>
      )}

      {/* Tampilan Mobile: Bottom Sheet 90dvh via Portal */}
      {isMobile && (
        <PemilihObatSheet
          isOpen={isOpen}
          query={query}
          onQueryChange={(q) => {
            setQuery(q);
            setActiveIndex(-1);
          }}
          onClose={handleClose}
        >
          {renderListContent()}
        </PemilihObatSheet>
      )}
    </div>
  );
}
