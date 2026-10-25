"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import {
  MoreVertical,
  Edit3,
  UserX,
  UserCheck,
  Link as LinkIcon,
  Unlink,
} from "lucide-react";
import { DialogTautkanAkun } from "./dialog-tautkan-akun";
import { DialogLepasTautan } from "./dialog-lepas-tautan";
import { DialogStatusPasien } from "./dialog-status-pasien";

interface PatientMoreMenuProps {
  patientId: string;
  patientNama: string;
  patientAktif?: boolean;
  userId?: string | null;
}

export function PatientMoreMenu({
  patientId,
  patientNama,
  patientAktif = true,
  userId,
}: PatientMoreMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [statusDialogType, setStatusDialogType] = useState<"nonaktif" | "aktif" | null>(null);
  const [isTautkanOpen, setIsTautkanOpen] = useState(false);
  const [isLepasOpen, setIsLepasOpen] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const updatePosition = () => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const popoverWidth = 200;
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

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        id="patient-more-btn"
        onClick={handleToggle}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-label="Menu aksi lainnya"
        className="inline-flex items-center gap-1.5 min-h-12 px-3 text-xs sm:text-sm font-medium rounded-xl border border-line bg-card text-ink hover:bg-sunken transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 cursor-pointer"
      >
        <MoreVertical size={16} aria-hidden />
        <span>Lainnya</span>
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
              width: "200px",
            }}
            className="z-50 bg-card border border-line rounded-xl shadow-md p-1.5 text-xs text-ink focus:outline-none"
          >
            <Link
              href={`/bidan/pasien/${patientId}/ubah`}
              onClick={() => setIsOpen(false)}
              role="menuitem"
              className="flex items-center gap-2.5 w-full px-3 py-2.5 rounded-lg text-ink hover:bg-sunken font-medium transition-colors"
            >
              <Edit3 size={15} className="text-ink-2" aria-hidden />
              <span>Ubah data</span>
            </Link>

            {userId ? (
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  setIsLepasOpen(true);
                }}
                role="menuitem"
                className="flex items-center gap-2.5 w-full px-3 py-2.5 rounded-lg text-ink hover:bg-sunken font-medium transition-colors cursor-pointer text-left"
              >
                <Unlink size={15} className="text-ink-2" aria-hidden />
                <span>Lepas tautan</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  setIsTautkanOpen(true);
                }}
                role="menuitem"
                className="flex items-center gap-2.5 w-full px-3 py-2.5 rounded-lg text-teal-700 hover:bg-teal-50 font-medium transition-colors cursor-pointer text-left"
              >
                <LinkIcon size={15} aria-hidden />
                <span>Tautkan akun</span>
              </button>
            )}

            {patientAktif ? (
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  setStatusDialogType("nonaktif");
                }}
                role="menuitem"
                className="flex items-center gap-2.5 w-full px-3 py-2.5 rounded-lg text-danger hover:bg-danger-bg font-medium transition-colors cursor-pointer text-left"
              >
                <UserX size={15} aria-hidden />
                <span>Nonaktifkan pasien</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  setStatusDialogType("aktif");
                }}
                role="menuitem"
                className="flex items-center gap-2.5 w-full px-3 py-2.5 rounded-lg text-teal-700 hover:bg-teal-50 font-medium transition-colors cursor-pointer text-left"
              >
                <UserCheck size={15} aria-hidden />
                <span>Aktifkan kembali</span>
              </button>
            )}
          </div>,
          document.body,
        )}

      <DialogStatusPasien
        type={statusDialogType}
        onClose={() => setStatusDialogType(null)}
        patientId={patientId}
        patientNama={patientNama}
      />

      <DialogTautkanAkun
        isOpen={isTautkanOpen}
        onClose={() => setIsTautkanOpen(false)}
        patientId={patientId}
        patientNama={patientNama}
      />

      <DialogLepasTautan
        isOpen={isLepasOpen}
        onClose={() => setIsLepasOpen(false)}
        patientId={patientId}
        patientNama={patientNama}
      />
    </>
  );
}
