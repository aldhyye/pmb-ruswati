"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Search, X } from "lucide-react";

interface PemilihObatSheetProps {
  isOpen: boolean;
  query: string;
  onQueryChange: (q: string) => void;
  onClose: () => void;
  children: ReactNode;
}

export function PemilihObatSheet({
  isOpen,
  query,
  onQueryChange,
  onClose,
  children,
}: PemilihObatSheetProps) {
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    // Kunci scroll body saat sheet terbuka
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Fokus ke kolom pencarian di bagian atas
    const timer = setTimeout(() => {
      searchInputRef.current?.focus();
    }, 50);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      clearTimeout(timer);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pilih obat dari stok"
      className="fixed inset-0 z-50 flex flex-col justify-end"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-ink/40 transition-opacity"
        onClick={onClose}
        aria-hidden
      />

      {/* Sheet Container 90dvh */}
      <div className="relative w-full h-[90dvh] max-h-[90dvh] bg-card rounded-t-2xl border-t border-line flex flex-col overflow-hidden z-10 shadow-xl">
        {/* Header dengan kolom cari di PALING ATAS */}
        <div className="p-3 border-b border-line bg-paper/60 flex items-center gap-2 shrink-0">
          <div className="relative flex-1">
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
              placeholder="Ketik nama obat..."
              className="w-full pl-9 pr-9 py-2.5 text-base bg-card border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-12"
            />
            {query && (
              <button
                type="button"
                onClick={() => onQueryChange("")}
                aria-label="Bersihkan pencarian"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-ink-2 hover:text-ink min-h-11 min-w-10 flex items-center justify-center rounded-md"
              >
                <X size={16} aria-hidden />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-3 py-2 text-xs font-semibold text-ink-2 hover:text-ink min-h-12 flex items-center justify-center rounded-lg border border-line bg-card active:bg-sunken"
          >
            Batal
          </button>
        </div>

        {/* Daftar hasil yang dapat digulir di bawah header */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-2">
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
}
