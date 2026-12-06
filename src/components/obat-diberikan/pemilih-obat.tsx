"use client";

import { useState, useRef, useEffect, useId, useMemo } from "react";
import { ChevronDown } from "lucide-react";
import { cariObat } from "@/lib/cari-obat";
import { PemilihObatList } from "./pemilih-obat-list";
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
  inputRef: externalInputRef,
  onSelectMedicine,
  onConvertToCustom,
  onClear,
  onQueryChange,
  resetSignal = 0,
}: PemilihObatProps) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const listboxId = `${inputId}-listbox`;

  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState(value);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [isMobile, setIsMobile] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const internalInputRef = useRef<HTMLInputElement>(null);
  const inputRef = externalInputRef || internalInputRef;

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

  // Kosongkan teks pencarian saat induk memicu reset (mis. tombol Batal / Kosongkan)
  const [prevResetSignal, setPrevResetSignal] = useState(resetSignal);
  if (resetSignal !== prevResetSignal) {
    setPrevResetSignal(resetSignal);
    setQuery("");
    setIsOpen(false);
    setActiveIndex(-1);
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
    onQueryChange?.(value);
  };

  const handleQueryInputChange = (nextVal: string) => {
    setQuery(nextVal);
    onQueryChange?.(nextVal);
    if (nextVal.trim() === "") {
      onClear?.();
    }
    setActiveIndex(-1);
  };

  const handleSelect = (item: ActiveMedicineOption) => {
    if (item.stokTersedia <= 0) return;
    setQuery(item.nama);
    setIsOpen(false);
    setActiveIndex(-1);
    onQueryChange?.(item.nama);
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
            handleQueryInputChange(e.target.value);
            if (!isOpen) setIsOpen(true);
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
          className="absolute right-1 top-1/2 -translate-y-1/2 p-2 text-ink-2 hover:text-ink min-h-11 min-w-10 flex items-center justify-center rounded-md"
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
          <PemilihObatList
            query={query}
            isQueryEmpty={isQueryEmpty}
            searchResults={searchResults}
            frequentMedicines={frequentMedicines}
            allAlphabetical={allAlphabetical}
            activeIndex={activeIndex}
            selectedMedicineId={selectedMedicineId}
            listboxId={listboxId}
            onSelect={handleSelect}
            onConvertToCustom={(q) => {
              setIsOpen(false);
              onConvertToCustom(q);
            }}
          />
        </PemilihObatPopover>
      )}

      {/* Tampilan Mobile: Bottom Sheet 90dvh via Portal */}
      {isMobile && (
        <PemilihObatSheet
          isOpen={isOpen}
          query={query}
          onQueryChange={handleQueryInputChange}
          onClose={handleClose}
        >
          <PemilihObatList
            query={query}
            isQueryEmpty={isQueryEmpty}
            searchResults={searchResults}
            frequentMedicines={frequentMedicines}
            allAlphabetical={allAlphabetical}
            activeIndex={activeIndex}
            selectedMedicineId={selectedMedicineId}
            listboxId={listboxId}
            onSelect={handleSelect}
            onConvertToCustom={(q) => {
              setIsOpen(false);
              onConvertToCustom(q);
            }}
          />
        </PemilihObatSheet>
      )}
    </div>
  );
}
