"use client";

import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

interface DialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  triggerRef?: React.RefObject<HTMLElement | null>;
}

/**
 * Dialog Modal Aksesibel:
 * - WAI-ARIA role="dialog", aria-modal="true"
 * - Fokus terkunci (focus trap) di dalam modal
 * - Menutup dengan tombol Escape
 * - Mengembalikan fokus ke pemicu saat ditutup
 * - Radius 16px (rounded-lg), border 1px tanpa bayangan
 */
export function Dialog({
  isOpen,
  onClose,
  title,
  description,
  children,
  triggerRef,
}: DialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = "dialog-title";
  const descId = "dialog-description";

  useEffect(() => {
    if (!isOpen) return;

    // Simpan elemen yang sebelumnya aktif jika triggerRef tidak disediakan
    const previouslyFocused = triggerRef?.current ?? (document.activeElement as HTMLElement | null);

    // Kunci scroll halaman saat dialog terbuka
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Fokus ke dialog atau elemen interaktif pertama
    const focusTimer = setTimeout(() => {
      if (dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        );
        if (focusable.length > 0) {
          focusable[0].focus();
        } else {
          dialogRef.current.focus();
        }
      }
    }, 50);

    // Keyboard handlers: Escape & Focus Trap
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === "Tab" && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (focusable.length === 0) return;

        const firstElement = focusable[0];
        const lastElement = focusable[focusable.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === firstElement) {
            e.preventDefault();
            lastElement.focus();
          }
        } else {
          if (document.activeElement === lastElement) {
            e.preventDefault();
            firstElement.focus();
          }
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      clearTimeout(focusTimer);
      // Kembalikan fokus ke pemicu
      previouslyFocused?.focus?.();
    };
  }, [isOpen, onClose, triggerRef]);

  if (!isOpen || typeof document === "undefined") return null;

  return createPortal(
    <div
      role="presentation"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        className="w-full max-w-md bg-card border border-line rounded-lg p-6 space-y-4 focus:outline-none max-h-[90dvh] overflow-y-auto"
      >
        {/* Header Dialog */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id={titleId} className="text-base sm:text-lg font-semibold text-ink leading-tight">
              {title}
            </h2>
            {description && (
              <p id={descId} className="text-xs sm:text-sm text-ink-2 mt-1">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="shrink-0 p-1 rounded-sm text-ink-2 hover:text-ink hover:bg-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-12 min-w-12 flex items-center justify-center"
          >
            <X size={18} aria-hidden />
          </button>
        </div>

        {/* Isi Dialog */}
        <div className="pt-2">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
