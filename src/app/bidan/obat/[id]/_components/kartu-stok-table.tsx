"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { formatTanggalIndo, formatJamWib } from "@/lib/format";
import { formatNomorRm } from "@/lib/nomor-rm";
import { formatAlasanStok } from "@/lib/alasan-stok";
import type { KartuStokItem } from "@/lib/queries/kartu-stok";
import { Badge } from "@/components/ui/Badge";
import { ArrowDownLeft, ArrowUpRight, User } from "lucide-react";
import { denganKembali } from "@/lib/navigasi";

interface KartuStokTableProps {
  items: KartuStokItem[];
  satuan: string;
}

export function KartuStokTable({ items, satuan }: KartuStokTableProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentUrl = searchParams.toString()
    ? `${pathname}?${searchParams.toString()}`
    : pathname;

  return (
    <div>
      {/* Tampilan Desktop Tabel Padat */}
      <div className="hidden md:block overflow-x-auto border border-line rounded-lg bg-card">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-line bg-sunken/60 text-ink-2 font-medium">
              <th scope="col" className="px-3 py-2.5">Tanggal & Jam</th>
              <th scope="col" className="px-3 py-2.5">Tipe</th>
              <th scope="col" className="px-3 py-2.5">Alasan</th>
              <th scope="col" className="px-3 py-2.5 text-right">Jumlah</th>
              <th scope="col" className="px-3 py-2.5">Keterangan / Pasien</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line text-ink">
            {items.map((item) => {
              const isMasuk = item.tipe === "MASUK";
              const patient = item.recordMedicine?.record?.patient;
              const record = item.recordMedicine?.record;

              return (
                <tr key={item.id} className="hover:bg-sunken/40 transition-colors">
                  <td className="px-3 py-2 whitespace-nowrap">
                    <span className="font-semibold text-ink tabular-nums mr-1.5">
                      {formatTanggalIndo(item.createdAt)}
                    </span>
                    <span className="text-[11px] text-ink-2 tabular-nums">
                      {formatJamWib(item.createdAt)}
                    </span>
                  </td>

                  <td className="px-3 py-2 whitespace-nowrap">
                    <Badge
                      variant={isMasuk ? "success" : "danger"}
                      icon={isMasuk ? <ArrowDownLeft size={11} /> : <ArrowUpRight size={11} />}
                    >
                      {item.tipe}
                    </Badge>
                  </td>

                  <td className="px-3 py-2 whitespace-nowrap font-medium text-ink">
                    {formatAlasanStok(item.alasan)}
                  </td>

                  <td className="px-3 py-2 text-right whitespace-nowrap font-bold tabular-nums">
                    <span className={isMasuk ? "text-success" : "text-danger"}>
                      {isMasuk ? `+${item.jumlah}` : `-${item.jumlah}`}
                    </span>{" "}
                    <span className="font-normal text-ink-2 text-[11px]">{satuan}</span>
                  </td>

                  <td className="px-3 py-2 text-xs text-ink-2 max-w-xs truncate">
                    {patient && record ? (
                      <Link
                        href={denganKembali(
                          `/bidan/pasien/${patient.id}/kunjungan/${record.id}`,
                          currentUrl,
                        )}
                        className="inline-flex items-center gap-1 text-teal-700 hover:text-teal-800 font-semibold"
                      >
                        <User size={12} aria-hidden />
                        <span>
                          {patient.nama} (RM-{formatNomorRm(patient.rmSeq)})
                        </span>
                      </Link>
                    ) : (
                      item.catatan || "-"
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Tampilan HP: Baris Dua Tingkat (tinggi <= 72px) */}
      <div className="md:hidden space-y-2">
        {items.map((item) => {
          const isMasuk = item.tipe === "MASUK";
          const patient = item.recordMedicine?.record?.patient;
          const record = item.recordMedicine?.record;

          return (
            <div
              key={item.id}
              className="bg-card border border-line rounded-lg p-2.5 min-h-[56px] max-h-[72px] flex flex-col justify-center space-y-1"
            >
              {/* Tingkat 1: Tipe + Alasan di kiri, Jumlah di kanan */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Badge
                    variant={isMasuk ? "success" : "danger"}
                    icon={isMasuk ? <ArrowDownLeft size={11} /> : <ArrowUpRight size={11} />}
                  >
                    {item.tipe}
                  </Badge>
                  <span className="text-xs font-semibold text-ink truncate">
                    {formatAlasanStok(item.alasan)}
                  </span>
                </div>
                <span
                  className={`text-xs font-bold tabular-nums shrink-0 ${
                    isMasuk ? "text-success" : "text-danger"
                  }`}
                >
                  {isMasuk ? `+${item.jumlah}` : `-${item.jumlah}`} {satuan}
                </span>
              </div>

              {/* Tingkat 2: Tanggal + Jam di kiri, Keterangan/Pasien di kanan */}
              <div className="flex items-center justify-between gap-2 text-[11px] text-ink-2">
                <span className="tabular-nums shrink-0">
                  {formatTanggalIndo(item.createdAt)} {formatJamWib(item.createdAt)}
                </span>
                <span className="truncate text-right">
                  {patient && record ? (
                    <Link
                      href={denganKembali(
                        `/bidan/pasien/${patient.id}/kunjungan/${record.id}`,
                        currentUrl,
                      )}
                      className="text-teal-700 font-semibold truncate hover:underline"
                    >
                      {patient.nama} (RM-{formatNomorRm(patient.rmSeq)})
                    </Link>
                  ) : (
                    item.catatan || "-"
                  )}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
