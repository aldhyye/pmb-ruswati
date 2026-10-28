"use client";

import React, { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { SlidersHorizontal, RotateCcw } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";

interface FilterBarProps {
  activeCount: number;
  onReset?: () => void;
  resetUrl?: string;
  children: React.ReactNode;
  className?: string;
}

export function FilterBar({
  activeCount,
  onReset,
  resetUrl,
  children,
  className = "",
}: FilterBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [isSheetOpen, setIsSheetOpen] = useState(false);

  const handleReset = () => {
    if (onReset) {
      onReset();
    } else if (resetUrl) {
      router.push(resetUrl);
    } else {
      router.push(pathname);
    }
  };

  return (
    <div className={`space-y-3 ${className}`}>
      {/* Tampilan Mobile: Tombol Filter dengan Lencana + Dialog Fokus Terkunci */}
      <div className="flex sm:hidden items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setIsSheetOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-line text-xs font-semibold text-ink hover:bg-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-12"
        >
          <SlidersHorizontal size={15} aria-hidden />
          <span>Filter</span>
          {activeCount > 0 && (
            <span className="w-5 h-5 flex items-center justify-center rounded-full bg-teal-700 text-white text-xs font-semibold tabular-nums">
              {activeCount}
            </span>
          )}
        </button>

        {activeCount > 0 && (
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-danger hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger rounded"
          >
            <RotateCcw size={13} aria-hidden />
            <span>Atur ulang filter</span>
          </button>
        )}

        <Dialog
          isOpen={isSheetOpen}
          onClose={() => setIsSheetOpen(false)}
          title="Filter Data"
          description="Sesuaikan filter pencarian dan periode data."
        >
          <div className="space-y-5 pt-1">
            {children}

            <div className="flex items-center justify-between gap-3 pt-4 border-t border-line">
              <button
                type="button"
                onClick={() => {
                  handleReset();
                  setIsSheetOpen(false);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-danger hover:underline rounded"
              >
                <RotateCcw size={13} aria-hidden />
                <span>Atur ulang</span>
              </button>

              <button
                type="button"
                onClick={() => setIsSheetOpen(false)}
                className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-teal-700 text-white hover:bg-teal-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-12 flex items-center justify-center"
              >
                Tutup & Terapkan
              </button>
            </div>
          </div>
        </Dialog>
      </div>

      {/* Tampilan Desktop: Inline dengan Tombol Atur Ulang Filter */}
      <div className="hidden sm:flex flex-col gap-3 p-4 bg-card border border-line rounded-xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex-1 min-w-0">{children}</div>

          {activeCount > 0 && (
            <div className="flex items-center shrink-0">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-danger hover:bg-danger-bg rounded-lg border border-transparent hover:border-danger/30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger min-h-11"
              >
                <RotateCcw size={13} aria-hidden />
                <span>Atur ulang filter</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
