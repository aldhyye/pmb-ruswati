"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { Calendar, ChevronDown } from "lucide-react";
import { presetPeriode, type PresetPeriode } from "@/lib/periode";
import { formatLabelPeriode } from "@/lib/periode-label";
import { FilterPeriodeShortcuts } from "./filter-periode-shortcuts";
import { FilterPeriodeCustomRange } from "./filter-periode-custom-range";
import { FilterPeriodeDesktop } from "./filter-periode-desktop";

interface FilterPeriodePopoverProps {
  currentDari?: string | null;
  currentSampai?: string | null;
  defaultPreset?: PresetPeriode;
  onApply: (dari?: string, sampai?: string) => void;
  align?: "left" | "right";
}

export function FilterPeriodePopover({
  currentDari,
  currentSampai,
  defaultPreset = "hari-ini",
  onApply,
  align = "left",
}: FilterPeriodePopoverProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [view, setView] = useState<"shortcuts" | "custom">("shortcuts");
  const [position, setPosition] = useState({
    top: 0,
    left: 0,
    width: 320,
    maxHeight: 340,
    isDesktop: false,
  });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const defaultRange = presetPeriode(defaultPreset);
  const displayLabel = formatLabelPeriode(
    currentDari,
    currentSampai,
    defaultPreset,
  );

  const isCustomOrNonDefault =
    Boolean(currentDari || currentSampai) &&
    (currentDari !== defaultRange.dari || currentSampai !== defaultRange.sampai);

  // Perbarui posisi portal di bawah pemicu (atau membalik ke atas) & deteksi batas layar (collisionPadding 16px)
  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const desktop = typeof window !== "undefined" && window.innerWidth >= 768;
    const panelWidth = Math.min(desktop ? 480 : 320, window.innerWidth - 32);
    const collisionPadding = 16;

    const isRightHalf =
      align === "right" || rect.left + rect.width / 2 > window.innerWidth / 2;
    const targetLeft = isRightHalf ? rect.right - panelWidth : rect.left;

    const clampedLeft = Math.max(
      collisionPadding,
      Math.min(window.innerWidth - panelWidth - collisionPadding, targetLeft),
    );

    const estimatedHeight = desktop ? 285 : (view === "custom" ? 280 : 340);
    const spaceBelow = window.innerHeight - rect.bottom - collisionPadding;
    const spaceAbove = rect.top - collisionPadding;

    const shouldFlip = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;

    let top: number;
    let availableHeight: number;

    if (shouldFlip) {
      availableHeight = Math.max(120, spaceAbove - 8);
      const panelActualHeight = Math.min(estimatedHeight, availableHeight);
      top = Math.max(collisionPadding, rect.top - 8 - panelActualHeight);
    } else {
      availableHeight = Math.max(120, spaceBelow - 8);
      top = rect.bottom + 8;
    }

    setPosition({
      top,
      left: clampedLeft,
      width: panelWidth,
      maxHeight: Math.min(estimatedHeight, availableHeight),
      isDesktop: desktop,
    });
  }, [align, view]);

  const handleOpen = () => {
    setView("shortcuts");
    updatePosition();
    setIsOpen(true);
  };

  const handleClose = useCallback(() => {
    setIsOpen(false);
    triggerRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        handleClose();
      }
    };

    const handleClickOutside = (e: MouseEvent) => {
      if (
        panelRef.current &&
        !panelRef.current.contains(e.target as Node) &&
        triggerRef.current &&
        !triggerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);

    const timer = setTimeout(() => {
      if (panelRef.current) {
        const focusable = panelRef.current.querySelector<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        );
        focusable?.focus();
      }
    }, 20);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen, updatePosition, handleClose]);

  const handleSelectShortcut = (preset: PresetPeriode) => {
    const range = presetPeriode(preset);
    onApply(range.dari, range.sampai);
    handleClose();
  };

  return (
    <div className="relative inline-block text-left">
      {/* Tombol Pemicu: 40px, ikon kalender, teks pendek maks 200px, chevron */}
      <button
        ref={triggerRef}
        type="button"
        onClick={isOpen ? handleClose : handleOpen}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        title={`Periode: ${displayLabel}`}
        className={`inline-flex items-center justify-between gap-2 h-10 px-3.5 rounded-lg border text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-11 cursor-pointer ${
          isCustomOrNonDefault
            ? "border-teal-700 bg-teal-50 text-teal-800"
            : "border-line bg-card text-ink hover:bg-sunken"
        }`}
      >
        <Calendar size={15} className="text-ink-2 shrink-0" aria-hidden />
        <span className="truncate max-w-50 text-left">
          <span className="text-ink-2 font-normal mr-1">Periode:</span>
          <span className="font-semibold text-ink">{displayLabel}</span>
        </span>
        <ChevronDown
          size={14}
          className={`text-ink-2 shrink-0 transition-transform duration-150 ${
            isOpen ? "rotate-180" : ""
          }`}
          aria-hidden
        />
      </button>

      {/* Panel Dirender via Portal ke document.body */}
      {isOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label="Filter Periode"
            style={{
              position: "fixed",
              top: `${position.top}px`,
              left: `${position.left}px`,
              width: `${position.width}px`,
              maxHeight: `${position.maxHeight}px`,
            }}
            className="z-50 bg-card border border-line rounded-xl shadow-md p-3 overflow-y-auto focus:outline-none text-ink"
          >
            {position.isDesktop ? (
              /* LAYAR LEBAR (>= 768px): Dua Kolom (Pintasan Kiri + Rentang Tanggal Kanan) <= 300px */
              <FilterPeriodeDesktop
                currentDari={currentDari}
                currentSampai={currentSampai}
                defaultRange={defaultRange}
                onSelectShortcut={handleSelectShortcut}
                onApply={onApply}
                onClose={handleClose}
              />
            ) : view === "shortcuts" ? (
              /* LAYAR HP (< 768px) TAMPILAN 1: Enam Pintasan + Satu Baris Pilih Rentang Tanggal (<= 340px) */
              <FilterPeriodeShortcuts
                currentDari={currentDari}
                currentSampai={currentSampai}
                defaultRange={defaultRange}
                onSelectShortcut={handleSelectShortcut}
                onOpenCustom={() => setView("custom")}
              />
            ) : (
              /* LAYAR HP (< 768px) TAMPILAN 2: Rentang Kustom Bertumpuk (<= 280px) */
              <FilterPeriodeCustomRange
                initialDari={currentDari || ""}
                initialSampai={currentSampai || ""}
                onBackToShortcuts={() => setView("shortcuts")}
                onApply={onApply}
                onClose={handleClose}
              />
            )}
          </div>,
          document.body,
        )}
    </div>
  );
}
