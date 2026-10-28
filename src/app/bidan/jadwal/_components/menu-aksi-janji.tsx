"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { MoreHorizontal, User, FileCheck2, XCircle, Ban } from "lucide-react";
import type { JanjiItem } from "@/lib/queries/jadwal";
import { denganKembali } from "@/lib/navigasi";

interface MenuAksiJanjiProps {
  item: JanjiItem;
  currentTanggal: string;
  onSelesai?: (id: string) => void;
  onOpenDialog?: (type: "tolak" | "batal", item: JanjiItem) => void;
}

export function MenuAksiJanji({
  item,
  currentTanggal,
  onSelesai,
  onOpenDialog,
}: MenuAksiJanjiProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const updatePosition = () => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const popoverWidth = 190;
    const targetLeft = rect.right - popoverWidth;
    const clampedLeft = Math.max(12, Math.min(window.innerWidth - popoverWidth - 12, targetLeft));

    // Bila posisi dekat bawah layar, munculkan di atas trigger
    const popoverHeight = 150;
    const showAbove = rect.bottom + popoverHeight > window.innerHeight;
    const top = showAbove ? rect.top - popoverHeight - 4 : rect.bottom + 4;

    setPosition({ top, left: clampedLeft });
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

  const patientDetailUrl = denganKembali(
    `/bidan/pasien/${item.patientId}`,
    `/bidan/jadwal?tanggal=${currentTanggal}`,
  );

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={handleToggle}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-label={`Menu aksi lainnya untuk ${item.patient.nama}`}
        className="p-2 text-ink-2 hover:text-ink hover:bg-sunken rounded-lg min-h-10 min-w-10 flex items-center justify-center transition-colors border border-line focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 cursor-pointer"
      >
        <MoreHorizontal size={16} aria-hidden />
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
            className="z-50 bg-card border border-line rounded-xl shadow-xl p-1.5 text-xs text-ink focus:outline-none animate-in fade-in duration-100 space-y-0.5"
          >
            {item.status === "DIKONFIRMASI" && onSelesai && (
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onSelesai(item.id);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-teal-800 hover:bg-teal-50 font-medium transition-colors min-h-10 text-left cursor-pointer"
              >
                <FileCheck2 size={14} className="text-teal-700 shrink-0" aria-hidden />
                <span>Tandai Selesai</span>
              </button>
            )}

            {item.status === "MENUNGGU" && onOpenDialog && (
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onOpenDialog("tolak", item);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-danger hover:bg-danger/10 font-medium transition-colors min-h-10 text-left cursor-pointer"
              >
                <XCircle size={14} className="text-danger shrink-0" aria-hidden />
                <span>Tolak Booking</span>
              </button>
            )}

            {(item.status === "MENUNGGU" || item.status === "DIKONFIRMASI") && onOpenDialog && (
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onOpenDialog("batal", item);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-ink-2 hover:bg-sunken font-medium transition-colors min-h-10 text-left cursor-pointer"
              >
                <Ban size={14} className="text-ink-2 shrink-0" aria-hidden />
                <span>Batalkan Janji</span>
              </button>
            )}

            <Link
              href={patientDetailUrl}
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-2 px-2.5 py-2 rounded-lg text-ink hover:bg-sunken font-medium transition-colors min-h-10"
            >
              <User size={14} className="text-teal-700 shrink-0" aria-hidden />
              <span>Lihat Profil Pasien</span>
            </Link>
          </div>,
          document.body,
        )}
    </>
  );
}
