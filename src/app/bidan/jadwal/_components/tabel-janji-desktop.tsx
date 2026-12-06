"use client";

import React from "react";
import Link from "next/link";
import { denganKembali } from "@/lib/navigasi";
import { formatNomorRm } from "@/lib/nomor-rm";
import type { JanjiItem } from "@/lib/queries/jadwal";
import { JenisBadge } from "@/components/patient/JenisBadge";
import { StatusBookingBadge } from "./status-booking-badge";
import { MenuAksiJanji } from "./menu-aksi-janji";

interface TabelJanjiDesktopProps {
  items: JanjiItem[];
  tanggal: string;
  isLampau?: boolean;
  onKonfirmasi: (id: string) => void;
  onSelesai: (id: string) => void;
  onOpenDialog: (type: "tolak" | "batal", item: JanjiItem) => void;
}

export function TabelJanjiDesktop({
  items,
  tanggal,
  isLampau = false,
  onKonfirmasi,
  onSelesai,
  onOpenDialog,
}: TabelJanjiDesktopProps) {
  return (
    <div className="hidden md:block overflow-x-auto">
      <table className="w-full text-left text-xs table-fixed">
        <colgroup>
          <col className="w-48" />
          <col className="w-28" />
          <col />
          <col className="w-36" />
          <col className="w-44" />
        </colgroup>
        <thead className="bg-sunken border-b border-line text-ink-2 font-semibold">
          <tr>
            <th className="py-3 px-4">Pasien</th>
            <th className="py-3 px-4">Jenis</th>
            <th className="py-3 px-4">Keluhan</th>
            <th className="py-3 px-4">Status</th>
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
                {/* Kolom Pasien */}
                <td className="py-3 px-4 min-w-0">
                  <Link
                    href={detailHref}
                    title={item.patient.nama}
                    className="font-semibold text-ink hover:text-teal-700 truncate block"
                  >
                    {item.patient.nama}
                  </Link>
                  <span className="text-xs text-ink-2 tabular-nums">
                    RM {formatNomorRm(item.patient.rmSeq)}
                  </span>
                </td>

                {/* Kolom Jenis */}
                <td className="py-3 px-4 min-w-0">
                  {item.jenis ? (
                    <JenisBadge jenis={item.jenis} />
                  ) : (
                    <span className="text-ink-2">-</span>
                  )}
                </td>

                {/* Kolom Keluhan: satu baris dipotong ellipsis, teks lengkap di title */}
                <td className="py-3 px-4 min-w-0">
                  <div
                    className="truncate text-ink"
                    title={item.keluhan || "-"}
                  >
                    {item.keluhan || "-"}
                  </div>
                  {item.alasanTolak && (
                    <div
                      className="text-xs text-danger mt-0.5 truncate"
                      title={`Alasan: ${item.alasanTolak}`}
                    >
                      Alasan: {item.alasanTolak}
                    </div>
                  )}
                </td>

                {/* Kolom Status: Badge + Urutan Tunggu (bila MENUNGGU) + Jam diajukan */}
                <td className="py-3 px-4 min-w-0">
                  <StatusBookingBadge status={item.status} />
                  {item.status === "MENUNGGU" && item.urutanTunggu !== undefined && (
                    <span className="block text-xs font-medium text-warning tabular-nums mt-0.5 whitespace-nowrap">
                      Urutan tunggu #{item.urutanTunggu}
                    </span>
                  )}
                  <span className="block text-xs text-ink-2 tabular-nums mt-0.5 whitespace-nowrap">
                    {jamDibuat} WIB
                  </span>
                </td>

                {/* Kolom Aksi: 1 Tombol Utama + 1 Menu ⋯ */}
                <td className="py-3 px-4 text-right min-w-0 whitespace-nowrap">
                  <div className="flex items-center justify-end gap-1.5">
                    {item.status === "MENUNGGU" && (
                      <button
                        type="button"
                        onClick={() => onKonfirmasi(item.id)}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg min-h-11 transition-colors cursor-pointer"
                      >
                        Konfirmasi
                      </button>
                    )}

                    {item.status === "DIKONFIRMASI" && !isLampau && (
                      <Link
                        href={catatHref}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg min-h-11 transition-colors inline-flex items-center justify-center whitespace-nowrap"
                      >
                        Catat kunjungan
                      </Link>
                    )}

                    {(item.status !== "MENUNGGU" &&
                      (item.status !== "DIKONFIRMASI" || isLampau)) && (
                      <span className="text-ink-2/40 px-2">-</span>
                    )}

                    <MenuAksiJanji
                      item={item}
                      currentTanggal={tanggal}
                      onSelesai={onSelesai}
                      onOpenDialog={onOpenDialog}
                    />
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
