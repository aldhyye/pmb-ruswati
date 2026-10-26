"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { Users, ChevronDown, Check, UserPlus } from "lucide-react";
import { gantiPasienAktifAction } from "@/app/pasien/actions";

export interface PasienRingkas {
  id: string;
  nama: string;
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
  const containerRef = useRef<HTMLDivElement>(null);

  const activePatient =
    patients.find((p) => p.id === activePatientId) || patients[0];

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  if (patients.length <= 1) {
    return (
      <Link
        href="/pasien/keluarga"
        className="inline-flex items-center gap-1.5 text-xs text-ink-2 hover:text-teal-800 transition-colors py-1 px-2 rounded-lg hover:bg-sunken min-h-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
      >
        <Users size={14} aria-hidden />
        <span className="font-medium truncate max-w-30">
          {activePatient ? activePatient.nama : "Keluarga"}
        </span>
      </Link>
    );
  }

  return (
    <div ref={containerRef} className="relative inline-block text-left">
      <button
        type="button"
        id="pemilih-pasien-btn"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-haspopup="true"
        aria-label="Pilih pasien aktif"
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-teal-900 bg-teal-50 border border-teal-200 hover:bg-teal-100/60 rounded-xl transition-colors min-h-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 cursor-pointer"
      >
        <Users size={14} className="text-teal-700" aria-hidden />
        <span className="truncate max-w-28 sm:max-w-36">
          {activePatient.nama}
        </span>
        <ChevronDown size={14} className="text-teal-700" aria-hidden />
      </button>

      {isOpen && (
        <div
          role="menu"
          aria-orientation="vertical"
          aria-labelledby="pemilih-pasien-btn"
          className="absolute right-0 mt-1.5 w-56 rounded-xl bg-card border border-line shadow-md p-1.5 z-50 focus:outline-none text-xs"
        >
          <div className="px-2.5 py-1.5 text-[11px] font-semibold text-ink-2 uppercase tracking-wider border-b border-line/60">
            Pilih Pasien Aktif
          </div>

          <div className="py-1 space-y-0.5">
            {patients.map((pat) => {
              const isActive = pat.id === activePatient.id;
              return (
                <form key={pat.id} action={gantiPasienAktifAction}>
                  <input type="hidden" name="patientId" value={pat.id} />
                  <button
                    type="submit"
                    onClick={() => setIsOpen(false)}
                    className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left transition-colors min-h-10 cursor-pointer ${
                      isActive
                        ? "bg-teal-50 font-semibold text-teal-800"
                        : "text-ink hover:bg-sunken font-medium"
                    }`}
                  >
                    <span className="truncate">{pat.nama}</span>
                    {isActive && <Check size={14} className="text-teal-700 shrink-0" />}
                  </button>
                </form>
              );
            })}
          </div>

          <div className="pt-1 border-t border-line/60">
            <Link
              href="/pasien/keluarga"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-2 w-full px-2.5 py-2 rounded-lg text-teal-800 hover:bg-teal-50 font-medium transition-colors min-h-10"
            >
              <UserPlus size={14} aria-hidden />
              <span>Kelola Anggota Keluarga</span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
