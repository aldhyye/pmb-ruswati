"use client";

import Link from "next/link";
import { denganKembali } from "@/lib/navigasi";
import { formatNomorRm } from "@/lib/nomor-rm";
import type { JanjiItem } from "@/lib/queries/jadwal";
import { JenisBadge } from "@/components/patient/JenisBadge";
import { StatusBookingBadge } from "./status-booking-badge";

interface DaftarJanjiMobileProps {
  items: JanjiItem[];
  tanggal: string;
  onKonfirmasi: (id: string) => void;
  onSelesai: (id: string) => void;
  onTolak: (item: JanjiItem) => void;
  onBatal: (item: JanjiItem) => void;
}

export function DaftarJanjiMobile({
  items,
  tanggal,
  onKonfirmasi,
  onSelesai,
  onTolak,
  onBatal,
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
          <div key={item.id} className="p-4 space-y-2">
            {/* Tingkat 1: Pasien di kiri, Status di kanan */}
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <Link
                  href={detailHref}
                  className="font-semibold text-sm text-ink hover:text-teal-700 truncate block"
                >
                  {item.patient.nama}
                </Link>
                <div className="flex items-center gap-2 text-xs text-ink-2 tabular-nums mt-0.5 flex-wrap">
                  <span>{formatNomorRm(item.patient.rmSeq)}</span>
                  <span>•</span>
                  {item.jenis ? (
                    <JenisBadge jenis={item.jenis} />
                  ) : (
                    <span>-</span>
                  )}
                  <span>•</span>
                  <span>{jamDibuat} WIB</span>
                </div>
              </div>
              <div className="shrink-0">
                <StatusBookingBadge status={item.status} />
              </div>
            </div>

            {/* Tingkat 2: Keluhan dan Aksi */}
            {item.keluhan && (
              <p className="text-xs text-ink line-clamp-2">{item.keluhan}</p>
            )}
            {item.alasanTolak && (
              <p className="text-[11px] text-danger">Alasan: {item.alasanTolak}</p>
            )}

            {item.status === "MENUNGGU" && (
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onKonfirmasi(item.id)}
                  className="flex-1 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg min-h-12"
                >
                  Konfirmasi
                </button>
                <button
                  type="button"
                  onClick={() => onTolak(item)}
                  className="flex-1 py-2 text-xs font-semibold text-danger border border-danger/40 hover:bg-danger-bg rounded-lg min-h-12"
                >
                  Tolak
                </button>
              </div>
            )}

            {item.status === "DIKONFIRMASI" && (
              <div className="flex flex-col gap-2 pt-1">
                <Link
                  href={catatHref}
                  className="w-full py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg min-h-12 flex items-center justify-center transition-colors"
                >
                  Catat kunjungan
                </Link>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSelesai(item.id)}
                    className="flex-1 py-2 text-xs font-semibold text-ink-2 border border-line hover:bg-sunken rounded-lg min-h-12"
                  >
                    Selesai
                  </button>
                  <button
                    type="button"
                    onClick={() => onBatal(item)}
                    className="flex-1 py-2 text-xs font-medium text-danger border border-danger/30 hover:bg-danger-bg rounded-lg min-h-12"
                  >
                    Batalkan
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
