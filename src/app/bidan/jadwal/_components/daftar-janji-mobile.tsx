"use client";

import React from "react";
import Link from "next/link";
import { denganKembali } from "@/lib/navigasi";
import { formatNomorRm } from "@/lib/nomor-rm";
import type { JanjiItem } from "@/lib/queries/jadwal";
import { JenisBadge } from "@/components/patient/JenisBadge";
import { StatusBookingBadge } from "./status-booking-badge";
import { MenuAksiJanji } from "./menu-aksi-janji";

interface DaftarJanjiMobileProps {
  items: JanjiItem[];
  tanggal: string;
  isLampau?: boolean;
  onKonfirmasi: (id: string) => void;
  onSelesai: (id: string) => void;
  onOpenDialog: (type: "tolak" | "batal", item: JanjiItem) => void;
}

export function DaftarJanjiMobile({
  items,
  tanggal,
  isLampau = false,
  onKonfirmasi,
  onSelesai,
  onOpenDialog,
}: DaftarJanjiMobileProps) {
  return (
    <div className="divide-y divide-line md:hidden">
      {items.map((item) => {
        const detailHref = denganKembali(
          `/bidan/pasien/${item.patient.id}`,
          `/bidan/jadwal?tanggal=${tanggal}`,
        );
        const catatHref = item.jenis
          ? denganKembali(
              `/bidan/pasien/${item.patient.id}/kunjungan/${item.jenis.toLowerCase()}`,
              `/bidan/jadwal?tanggal=${tanggal}`,
            )
          : denganKembali(
              `/bidan/pasien/${item.patient.id}/kunjungan/baru`,
              `/bidan/jadwal?tanggal=${tanggal}`,
            );
        const jamDibuat = new Intl.DateTimeFormat("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
          timeZone: "Asia/Jakarta",
        }).format(new Date(item.createdAt));

        return (
          <div key={item.id} className="p-4 space-y-2.5">
            {/* Bagian Atas: Pasien, RM, Jenis, dan Status */}
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <Link
                  href={detailHref}
                  className="font-semibold text-sm text-ink hover:text-teal-700 truncate block"
                >
                  {item.patient.nama}
                </Link>
                <div className="flex items-center gap-1.5 text-xs text-ink-2 tabular-nums mt-0.5 flex-wrap">
                  <span>RM {formatNomorRm(item.patient.rmSeq)}</span>
                  <span>•</span>
                  <span>{jamDibuat} WIB</span>
                  {item.status === "MENUNGGU" && item.urutanTunggu !== undefined && (
                    <>
                      <span>•</span>
                      <span className="font-medium text-warning">
                        Urutan tunggu #{item.urutanTunggu}
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {item.jenis && <JenisBadge jenis={item.jenis} />}
                <StatusBookingBadge status={item.status} />
              </div>
            </div>

            {/* Bagian Tengah: Keluhan & Alasan */}
            {item.keluhan && (
              <p className="text-xs text-ink-2 bg-paper/70 p-2.5 rounded-lg border border-line/60 line-clamp-2">
                &ldquo;{item.keluhan}&rdquo;
              </p>
            )}
            {item.alasanTolak && (
              <p className="text-xs text-danger bg-danger/5 px-2.5 py-1 rounded border border-danger/20">
                Alasan: {item.alasanTolak}
              </p>
            )}

            {/* Bagian Bawah: Tombol Aksi Utama + Menu ⋯ */}
            <div className="flex items-center justify-end gap-2 pt-1 border-t border-line/40">
              {item.status === "MENUNGGU" && (
                <button
                  type="button"
                  onClick={() => onKonfirmasi(item.id)}
                  className="flex-1 py-2 px-3 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg min-h-11 transition-colors text-center cursor-pointer"
                >
                  Konfirmasi
                </button>
              )}

              {item.status === "DIKONFIRMASI" && !isLampau && (
                <Link
                  href={catatHref}
                  className="flex-1 py-2 px-3 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg min-h-11 transition-colors text-center inline-flex items-center justify-center cursor-pointer"
                >
                  Catat kunjungan
                </Link>
              )}

              <MenuAksiJanji
                item={item}
                currentTanggal={tanggal}
                onSelesai={onSelesai}
                onOpenDialog={onOpenDialog}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
