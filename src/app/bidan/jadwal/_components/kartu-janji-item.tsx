"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  MoreVertical,
  CheckCircle,
  Play,
  XCircle,
  Ban,
  User,
  Phone,
  MessageSquare,
  FileCheck2,
} from "lucide-react";
import type { JanjiItem } from "@/lib/queries/jadwal";
import { formatNomorRm } from "@/lib/nomor-rm";
import { StatusBookingBadge } from "./status-booking-badge";
import { denganKembali } from "@/lib/navigasi";

interface KartuJanjiItemProps {
  item: JanjiItem;
  currentTanggal: string;
  onKonfirmasi: (id: string) => void;
  onTandaiSelesai: (id: string) => void;
  onOpenDialog: (type: "tolak" | "batal", item: JanjiItem) => void;
}

const JENIS_LABEL: Record<string, string> = {
  ANC: "Kehamilan (ANC)",
  IMUNISASI: "Imunisasi",
  KB: "Keluarga Berencana (KB)",
  UMUM: "Pemeriksaan Umum",
};

export function KartuJanjiItem({
  item,
  currentTanggal,
  onKonfirmasi,
  onTandaiSelesai,
  onOpenDialog,
}: KartuJanjiItemProps) {
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowMenu(false);
      }
    }
    if (showMenu) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [showMenu]);

  const jenisLabel = item.jenis ? JENIS_LABEL[item.jenis] || item.jenis : "Kunjungan";
  const rmFormatted = formatNomorRm(item.patient.rmSeq);

  const visitPath = item.jenis
    ? `/bidan/pasien/${item.patientId}/kunjungan/${item.jenis.toLowerCase()}`
    : `/bidan/pasien/${item.patientId}/kunjungan/baru`;
  const visitUrl = denganKembali(visitPath, `/bidan/jadwal?tanggal=${currentTanggal}`);
  const patientDetailUrl = denganKembali(
    `/bidan/pasien/${item.patientId}`,
    `/bidan/jadwal?tanggal=${currentTanggal}`,
  );

  return (
    <div className="bg-card border border-line rounded-xl p-3.5 sm:p-4 hover:border-teal-200 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      {/* Kolom Informasi Pasien & Layanan */}
      <div className="space-y-1.5 min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={patientDetailUrl}
            className="font-bold text-ink hover:text-teal-800 text-sm sm:text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded truncate"
          >
            {item.patient.nama}
          </Link>
          <span className="text-xs font-mono font-medium text-ink-2 bg-sunken px-1.5 py-0.5 rounded">
            RM {rmFormatted}
          </span>
          <StatusBookingBadge status={item.status} />
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-2">
          <span className="font-semibold text-teal-800 bg-teal-50 px-2 py-0.5 rounded">
            {jenisLabel}
          </span>

          {item.patient.telepon && (
            <span className="flex items-center gap-1 tabular-nums">
              <Phone size={12} className="text-ink-2" aria-hidden />
              {item.patient.telepon}
            </span>
          )}
        </div>

        {item.keluhan && (
          <p className="text-xs text-ink-2 italic bg-paper/80 p-2 rounded-lg border border-line/60 flex items-start gap-1.5">
            <MessageSquare size={13} className="text-teal-700 shrink-0 mt-0.5" aria-hidden />
            <span>&ldquo;{item.keluhan}&rdquo;</span>
          </p>
        )}

        {item.alasanTolak && (item.status === "DITOLAK" || item.status === "BATAL") && (
          <p className="text-xs text-danger/90 bg-danger/5 px-2 py-1 rounded border border-danger/20">
            Alasan: {item.alasanTolak}
          </p>
        )}
      </div>

      {/* Kolom Aksi: 1 Tombol Utama + Popover Menu "Lainnya" */}
      <div className="flex items-center justify-end gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-line/60">
        {/* Tombol Utama Menurut Status */}
        {item.status === "MENUNGGU" && (
          <button
            type="button"
            onClick={() => onKonfirmasi(item.id)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-xl transition-colors min-h-11 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 cursor-pointer"
          >
            <CheckCircle size={15} aria-hidden />
            <span>Konfirmasi</span>
          </button>
        )}

        {item.status === "DIKONFIRMASI" && (
          <Link
            href={visitUrl}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-xl transition-colors min-h-11 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
          >
            <Play size={14} aria-hidden />
            <span>Mulai Kunjungan</span>
          </Link>
        )}

        {/* Menu Popover "Lainnya" */}
        <div ref={menuRef} className="relative inline-block text-left">
          <button
            type="button"
            onClick={() => setShowMenu(!showMenu)}
            aria-label="Aksi lainnya untuk janji ini"
            className="p-2 text-ink-2 hover:text-ink hover:bg-sunken rounded-xl min-h-11 min-w-11 flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 cursor-pointer border border-line"
          >
            <MoreVertical size={16} aria-hidden />
          </button>

          {showMenu && (
            <div
              role="menu"
              className="absolute right-0 bottom-full sm:bottom-auto sm:top-full mb-1.5 sm:mb-0 sm:mt-1.5 w-48 rounded-xl bg-card border border-line shadow-lg p-1.5 z-30 focus:outline-none text-xs space-y-0.5"
            >
              <Link
                href={patientDetailUrl}
                onClick={() => setShowMenu(false)}
                className="flex items-center gap-2 px-2.5 py-2 rounded-lg text-ink hover:bg-sunken font-medium transition-colors min-h-10"
              >
                <User size={14} aria-hidden />
                <span>Lihat Profil Pasien</span>
              </Link>

              {item.status === "DIKONFIRMASI" && (
                <button
                  type="button"
                  onClick={() => {
                    setShowMenu(false);
                    onTandaiSelesai(item.id);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-teal-800 hover:bg-teal-50 font-medium transition-colors min-h-10 text-left cursor-pointer"
                >
                  <FileCheck2 size={14} aria-hidden />
                  <span>Tandai Selesai</span>
                </button>
              )}

              {item.status === "MENUNGGU" && (
                <button
                  type="button"
                  onClick={() => {
                    setShowMenu(false);
                    onOpenDialog("tolak", item);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-danger hover:bg-danger/10 font-medium transition-colors min-h-10 text-left cursor-pointer"
                >
                  <XCircle size={14} aria-hidden />
                  <span>Tolak Booking</span>
                </button>
              )}

              {(item.status === "MENUNGGU" || item.status === "DIKONFIRMASI") && (
                <button
                  type="button"
                  onClick={() => {
                    setShowMenu(false);
                    onOpenDialog("batal", item);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-ink-2 hover:bg-sunken font-medium transition-colors min-h-10 text-left cursor-pointer"
                >
                  <Ban size={14} aria-hidden />
                  <span>Batalkan Janji</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
