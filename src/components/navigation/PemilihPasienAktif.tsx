"use client";

import React, { useState, useRef, useEffect, useTransition } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Users, ChevronDown, Check, Settings, X } from "lucide-react";
import { gantiPasienAktifAction } from "@/app/pasien/actions";

export interface PasienRingkas {
  id: string;
  nama: string;
  infoRingkas?: string;
}

interface PemilihPasienAktifProps {
  patients: PasienRingkas[];
  activePatientId?: string;
}

export function PemilihPasienAktif({
  patients,
  activePatientId,
}: PemilihPasienAktifProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const containerRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  const activePatient =
    patients.find((p) => p.id === activePatientId) || patients[0];

  const navKey = `${pathname}|${activePatientId ?? ""}`;
  const [prevNavKey, setPrevNavKey] = useState(navKey);
  if (navKey !== prevNavKey) {
    setPrevNavKey(navKey);
    if (isOpen) setIsOpen(false);
  }

  const handleGantiPasien = (formData: FormData) => {
    startTransition(async () => {
      try {
        await gantiPasienAktifAction(formData);
      } finally {
        setIsOpen(false);
      }
    });
  };

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    }
    function handleClickOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("keydown", handleKeyDown);
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  if (patients.length <= 1) {
    return (
      <div className="flex items-center gap-2 text-xs">
        <span className="font-semibold text-ink truncate max-w-28 sm:max-w-40">
          {activePatient ? activePatient.nama : "Keluarga"}
        </span>
        <span className="text-line" aria-hidden>
          |
        </span>
        <Link
          href="/pasien/keluarga"
          className="text-teal-700 hover:text-teal-800 font-semibold underline underline-offset-2 py-1 px-1 min-h-11 flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded"
        >
          Kelola anggota keluarga
        </Link>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative inline-block text-left">
      <button
        type="button"
        id="pemilih-pasien-btn"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-label={`Pilih anggota keluarga aktif, saat ini: ${activePatient?.nama}`}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-teal-900 bg-teal-50 border border-teal-200 hover:bg-teal-100/70 rounded-xl transition-colors min-h-11 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 cursor-pointer"
      >
        <Users size={15} className="text-teal-700 shrink-0" aria-hidden />
        <span className="truncate max-w-28 sm:max-w-40">
          {activePatient?.nama}
        </span>
        <ChevronDown
          size={14}
          className={`text-teal-700 shrink-0 transition-transform ${
            isOpen ? "rotate-180" : ""
          }`}
          aria-hidden
        />
      </button>

      {isOpen && (
        <>
          {/* Backdrop gelap di layar mobile (< 640px) */}
          <div
            className="fixed inset-0 bg-ink/30 z-40 sm:hidden"
            onClick={() => setIsOpen(false)}
            aria-hidden
          />

          {/* Menu / Bottom Sheet: di HP menempel di atas bar bawah (bottom-16), di laptop popover kanan */}
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="judul-pemilih-keluarga"
            className="fixed inset-x-2 bottom-18 sm:bottom-auto sm:inset-x-auto sm:absolute sm:right-0 sm:top-full sm:mt-1.5 w-auto sm:w-72 rounded-2xl sm:rounded-xl bg-card border border-line shadow-xl p-2 z-50 focus:outline-none text-xs animate-in fade-in sm:zoom-in-95 duration-150"
          >
            <div className="flex items-center justify-between px-2.5 py-1.5 border-b border-line/60">
              <span
                id="judul-pemilih-keluarga"
                className="text-xs font-semibold text-ink-2 uppercase tracking-wider"
              >
                Pilih Anggota Keluarga
              </span>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Tutup pemilih"
                className="sm:hidden p-1 text-ink-2 hover:text-ink rounded-lg"
              >
                <X size={16} aria-hidden />
              </button>
            </div>

            <div className="py-1.5 space-y-1 max-h-60 overflow-y-auto">
              {patients.map((pat) => {
                const isActive = pat.id === activePatient?.id;
                return (
                  <form key={pat.id} action={handleGantiPasien}>
                    <input type="hidden" name="patientId" value={pat.id} />
                    <input type="hidden" name="currentPath" value={pathname} />
                    <button
                      type="submit"
                      disabled={isPending}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left transition-colors min-h-11 cursor-pointer disabled:opacity-60 ${
                        isActive
                          ? "bg-teal-50/80 font-semibold text-teal-800 border border-teal-200/80"
                          : "text-ink hover:bg-sunken font-medium border border-transparent"
                      }`}
                    >
                      <div className="flex flex-col min-w-0 pr-2">
                        <span className="truncate font-semibold text-ink">
                          {pat.nama}
                        </span>
                        {pat.infoRingkas && (
                          <span className="text-xs text-ink-2 mt-0.5">
                            {pat.infoRingkas}
                          </span>
                        )}
                      </div>
                      {isActive && (
                        <div className="w-5 h-5 rounded-full bg-teal-700 text-card flex items-center justify-center shrink-0">
                          <Check size={12} strokeWidth={3} aria-hidden />
                        </div>
                      )}
                    </button>
                  </form>
                );
              })}
            </div>

            <div className="pt-1.5 border-t border-line/60">
              <Link
                href="/pasien/keluarga"
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-ink-2 hover:text-ink hover:bg-sunken font-medium transition-colors min-h-11"
              >
                <Settings size={15} aria-hidden />
                <span>Kelola Anggota Keluarga</span>
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
