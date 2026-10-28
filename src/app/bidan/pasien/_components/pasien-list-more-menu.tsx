"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { MoreVertical, UserCheck } from "lucide-react";
import { denganKembali } from "@/lib/navigasi";

export function PasienListMoreMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const updatePosition = () => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const popoverWidth = 190;
    const targetLeft = rect.right - popoverWidth;
    const clampedLeft = Math.max(16, Math.min(window.innerWidth - popoverWidth - 16, targetLeft));

    setPosition({
      top: rect.bottom + 6,
      left: clampedLeft,
    });
  };

  const handleToggle = () => {
    if (!isOpen) {
      updatePosition();
      setIsOpen(true);
    } else {
      setIsOpen(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;

    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handleClickOutside = (e: MouseEvent) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node) &&
        triggerRef.current &&
        !triggerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const targetUrl = denganKembali("/bidan/akun-pasien", "/bidan/pasien");

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        id="pasien-list-more-btn"
        onClick={handleToggle}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-label="Menu aksi lainnya daftar pasien"
        className="inline-flex items-center gap-1.5 min-h-11 px-3 text-xs sm:text-sm font-medium rounded-lg border border-line bg-card text-ink hover:bg-sunken transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 cursor-pointer"
      >
        <MoreVertical size={16} aria-hidden />
        <span className="hidden sm:inline">Lainnya</span>
      </button>

      {isOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={popoverRef}
            role="menu"
            aria-label="Aksi lainnya"
            style={{
              position: "fixed",
              top: `${position.top}px`,
              left: `${position.left}px`,
              width: "190px",
            }}
            className="z-50 bg-card border border-line rounded-xl shadow-md p-1.5 text-xs text-ink focus:outline-none"
          >
            <Link
              href={targetUrl}
              onClick={() => setIsOpen(false)}
              role="menuitem"
              className="flex items-center gap-2.5 w-full px-3 py-2.5 rounded-lg text-ink hover:bg-sunken font-medium transition-colors"
            >
              <UserCheck size={15} className="text-teal-700" aria-hidden />
              <span>Akun belum tertaut</span>
            </Link>
          </div>,
          document.body,
        )}
    </>
  );
}
