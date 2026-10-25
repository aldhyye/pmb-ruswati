"use client";

import React, { useState, useRef, useEffect, useTransition } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { MoreVertical, Edit3, UserX, UserCheck, AlertTriangle, CheckCircle2 } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";
import { nonaktifkanPasienAction, aktifkanPasienAction } from "@/app/bidan/pasien/actions";

interface PatientMoreMenuProps {
  patientId: string;
  patientNama: string;
  patientAktif?: boolean;
}

export function PatientMoreMenu({
  patientId,
  patientNama,
  patientAktif = true,
}: PatientMoreMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isDeactivateOpen, setIsDeactivateOpen] = useState(false);
  const [isActivateOpen, setIsActivateOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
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

  const handleDeactivate = () => {
    startTransition(async () => {
      await nonaktifkanPasienAction(patientId);
    });
  };

  const handleActivate = () => {
    startTransition(async () => {
      await aktifkanPasienAction(patientId);
    });
  };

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
              width: "190px",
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

            {patientAktif ? (
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  setIsDeactivateOpen(true);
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
                  setIsActivateOpen(true);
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

      {/* Dialog Konfirmasi Penonaktifan Pasien */}
      <Dialog
        isOpen={isDeactivateOpen}
        onClose={() => setIsDeactivateOpen(false)}
        title="Nonaktifkan Pasien?"
        description="Konfirmasi penonaktifan data rekam medis pasien"
      >
        <div className="space-y-4">
          <div className="p-3.5 rounded-lg bg-warning-bg border border-warning/30 flex items-start gap-2.5">
            <AlertTriangle size={18} className="text-warning shrink-0 mt-0.5" aria-hidden />
            <p className="text-xs text-ink leading-relaxed">
              Data pasien <span className="font-semibold">{patientNama}</span> dan seluruh riwayat rekam medis tidak akan dihapus, namun pasien tidak akan dapat menerima kunjungan baru sebelum diaktifkan kembali.
            </p>
          </div>

          <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsDeactivateOpen(false)}
              disabled={isPending}
              className="w-full sm:w-auto"
            >
              Batal
            </Button>
            <button
              type="button"
              onClick={handleDeactivate}
              disabled={isPending}
              className="w-full sm:w-auto min-h-12 px-5 text-sm font-semibold rounded-xl bg-danger text-white hover:bg-danger/90 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger disabled:opacity-50 cursor-pointer"
            >
              {isPending ? "Memproses…" : "Ya, Nonaktifkan"}
            </button>
          </div>
        </div>
      </Dialog>

      {/* Dialog Konfirmasi Pengaktifan Kembali Pasien */}
      <Dialog
        isOpen={isActivateOpen}
        onClose={() => setIsActivateOpen(false)}
        title="Aktifkan Kembali Pasien?"
        description="Konfirmasi pengaktifan kembali status rekam medis pasien"
      >
        <div className="space-y-4">
          <div className="p-3.5 rounded-lg bg-teal-50 border border-teal-200 flex items-start gap-2.5">
            <CheckCircle2 size={18} className="text-teal-700 shrink-0 mt-0.5" aria-hidden />
            <p className="text-xs text-ink leading-relaxed">
              Data pasien <span className="font-semibold">{patientNama}</span> akan kembali aktif dan dapat dicatatkan kunjungan baru.
            </p>
          </div>

          <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsActivateOpen(false)}
              disabled={isPending}
              className="w-full sm:w-auto"
            >
              Batal
            </Button>
            <button
              type="button"
              onClick={handleActivate}
              disabled={isPending}
              className="w-full sm:w-auto min-h-12 px-5 text-sm font-semibold rounded-xl bg-teal-700 text-white hover:bg-teal-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 disabled:opacity-50 cursor-pointer"
            >
              {isPending ? "Memproses…" : "Ya, Aktifkan Kembali"}
            </button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
