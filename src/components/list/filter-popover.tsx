"use client";

import React, { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

interface FilterPopoverProps {
  label: string;
  value: string;
  isActive?: boolean;
  align?: "left" | "right";
  children: (helpers: { close: () => void }) => React.ReactNode;
}

export function FilterPopover({
  label,
  value,
  isActive = false,
  align = "left",
  children,
}: FilterPopoverProps) {
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  // Tutup bila klik di luar
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(event.target as Node) &&
        triggerRef.current &&
        !triggerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  // Kunci fokus sederhana ke dalam popover saat dibuka
  useEffect(() => {
    if (isOpen && popoverRef.current) {
      const focusable = popoverRef.current.querySelector<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      );
      focusable?.focus();
    }
  }, [isOpen]);

  return (
    <div className="relative inline-block text-left">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        className={`inline-flex items-center justify-between gap-2 h-10 px-3.5 rounded-lg border text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-10 ${
          isActive
            ? "border-teal-700 bg-teal-50 text-teal-800"
            : "border-line bg-card text-ink hover:bg-sunken"
        }`}
      >
        <span className="truncate max-w-[200px]">
          <span className="text-ink-2 font-normal mr-1">{label}:</span>
          <span className="font-semibold text-ink">{value}</span>
        </span>
        <ChevronDown
          size={14}
          className={`text-ink-2 shrink-0 transition-transform duration-150 ${
            isOpen ? "rotate-180" : ""
          }`}
          aria-hidden
        />
      </button>

      {isOpen && (
        <div
          ref={popoverRef}
          role="dialog"
          aria-modal="true"
          className={`absolute ${
            align === "right" ? "right-0" : "left-0"
          } mt-1.5 w-72 sm:w-80 bg-card border border-line rounded-xl shadow-lg p-3 z-30 focus:outline-none`}
        >
          {children({ close: () => setIsOpen(false) })}
        </div>
      )}
    </div>
  );
}
