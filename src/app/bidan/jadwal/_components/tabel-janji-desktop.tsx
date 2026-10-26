"use client";

import Link from "next/link";
import { denganKembali } from "@/lib/navigasi";
import { formatNomorRm } from "@/lib/nomor-rm";
import type { JanjiItem } from "@/lib/queries/jadwal";
import { JenisBadge } from "@/components/patient/JenisBadge";
import { StatusBookingBadge } from "./status-booking-badge";

interface TabelJanjiDesktopProps {
  items: JanjiItem[];
  tanggal: string;
  onKonfirmasi: (id: string) => void;
  onSelesai: (id: string) => void;
  onTolak: (item: JanjiItem) => void;
  onBatal: (item: JanjiItem) => void;
}

export function TabelJanjiDesktop({
  items,
  tanggal,
  onKonfirmasi,
  onSelesai,
  onTolak,
  onBatal,
}: TabelJanjiDesktopProps) {
  return (
    <div className="hidden md:block overflow-x-auto">
      <table className="w-full text-left text-xs table-fixed">
        <colgroup>
          <col className="w-44" />
          <col className="w-28" />
          <col className="w-52" />
          <col className="w-28" />
          <col className="w-24" />
          <col className="w-60" />
        </colgroup>
        <thead className="bg-sunken border-b border-line text-ink-2 font-semibold">
          <tr>
            <th className="py-3 px-4">Pasien</th>
            <th className="py-3 px-4">Jenis</th>
            <th className="py-3 px-4">Keluhan</th>
            <th className="py-3 px-4">Status</th>
            <th className="py-3 px-4">Diajukan</th>
            <th className="py-3 px-4 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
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
              <tr key={item.id} className="hover:bg-sunken/40 transition-colors">
                <td className="py-3 px-4">
                  <Link
                    href={detailHref}
                    className="font-semibold text-ink hover:text-teal-700 truncate block"
                  >
                    {item.patient.nama}
                  </Link>
                  <span className="text-[11px] text-ink-2 tabular-nums">
                    {formatNomorRm(item.patient.rmSeq)}
                  </span>
                </td>
                <td className="py-3 px-4">
                  {item.jenis ? (
                    <JenisBadge jenis={item.jenis} />
                  ) : (
                    <span className="text-ink-2">-</span>
                  )}
                </td>
                <td className="py-3 px-4">
                  <p className="line-clamp-2 text-ink">
                    {item.keluhan || "-"}
                  </p>
                  {item.alasanTolak && (
                    <p className="text-[11px] text-danger mt-0.5 truncate">
                      Alasan: {item.alasanTolak}
                    </p>
                  )}
                </td>
                <td className="py-3 px-4">
                  <StatusBookingBadge status={item.status} />
                </td>
                <td className="py-3 px-4 text-ink-2 tabular-nums whitespace-nowrap">
                  {jamDibuat} WIB
                </td>
                <td className="py-3 px-4 text-right whitespace-nowrap">
                  {item.status === "MENUNGGU" && (
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => onKonfirmasi(item.id)}
                        className="px-2.5 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg min-h-10 transition-colors"
                      >
                        Konfirmasi
                      </button>
                      <button
                        type="button"
                        onClick={() => onTolak(item)}
                        className="px-2.5 py-1.5 text-xs font-semibold text-danger border border-danger/40 hover:bg-danger-bg rounded-lg min-h-10 transition-colors"
                      >
                        Tolak
                      </button>
                    </div>
                  )}
                  {item.status === "DIKONFIRMASI" && (
                    <div className="flex items-center justify-end gap-1.5">
                      <Link
                        href={catatHref}
                        className="px-2.5 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg min-h-10 transition-colors inline-flex items-center justify-center whitespace-nowrap"
                      >
                        Catat kunjungan
                      </Link>
                      <button
                        type="button"
                        onClick={() => onSelesai(item.id)}
                        className="px-2.5 py-1.5 text-xs font-semibold text-ink-2 border border-line hover:bg-sunken rounded-lg min-h-10 transition-colors"
                      >
                        Selesai
                      </button>
                      <button
                        type="button"
                        onClick={() => onBatal(item)}
                        className="px-2.5 py-1.5 text-xs font-medium text-danger border border-danger/30 hover:bg-danger-bg rounded-lg min-h-10 transition-colors"
                      >
                        Batalkan
                      </button>
                    </div>
                  )}
                  {item.status !== "MENUNGGU" && item.status !== "DIKONFIRMASI" && (
                    <span className="text-ink-2/40">-</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
