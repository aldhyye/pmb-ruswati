"use client";

import React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CalendarCheck2, Phone, Calendar } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { denganKembali } from "@/lib/navigasi";
import { formatNomorRm } from "@/lib/nomor-rm";
import { formatTanggal } from "@/lib/format";
import type { KontrolTerjadwalResult } from "@/lib/queries/jadwal";
import { Pagination } from "@/components/list/Pagination";
import { DateField } from "@/components/DateField";

interface TabKontrolProps {
  data: KontrolTerjadwalResult;
  startDate: string;
  endDate: string;
}

export function TabKontrol({ data, startDate, endDate }: TabKontrolProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleDateChange = (key: "dari" | "sampai", val: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (val) {
      params.set(key, val);
    } else {
      params.delete(key);
    }
    params.delete("page");
    router.push(`/bidan/jadwal?${params.toString()}`);
  };

  return (
    <div className="space-y-3.5">
      {/* Baris Navigasi Periode Ringkas (~48px) */}
      <div className="bg-card border border-line rounded-xl px-3 py-2 sm:px-4 sm:py-2.5 flex flex-wrap items-center justify-between gap-2.5 min-h-12 text-xs">
        <div className="flex items-center gap-1.5 font-medium text-ink">
          <span>Periode Kontrol:</span>
          <span className="text-[11px] text-ink-2 hidden sm:inline">
            (KB & Imunisasi)
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
          <div className="flex items-center gap-1.5 flex-1 sm:flex-initial">
            <DateField
              value={startDate}
              onChange={(e) => handleDateChange("dari", e.target.value)}
              aria-label="Tanggal awal kontrol"
              className="text-xs min-h-10 w-full sm:w-auto"
            />
          </div>
          <span className="text-xs text-ink-2 shrink-0">s.d.</span>
          <div className="flex items-center gap-1.5 flex-1 sm:flex-initial">
            <DateField
              value={endDate}
              onChange={(e) => handleDateChange("sampai", e.target.value)}
              aria-label="Tanggal akhir kontrol"
              className="text-xs min-h-10 w-full sm:w-auto"
            />
          </div>
        </div>
      </div>

      {/* Kontainer Data: Dimensi Tetap */}
      <div className="bg-card border border-line rounded-xl overflow-hidden min-h-75 shadow-none">
        {data.items.length === 0 ? (
          <div className="p-8 sm:p-12 text-center flex flex-col items-center justify-center space-y-2">
            <CalendarCheck2 size={32} className="text-ink-2/40 mb-1" aria-hidden />
            <h3 className="text-sm sm:text-base font-semibold text-ink">
              Tidak ada jadwal kontrol pada rentang ini
            </h3>
            <p className="text-xs text-ink-2 max-w-sm">
              Semua pasien KB dan imunisasi sudah berkunjung atau belum ada tanggal kontrol berikutnya.
            </p>
          </div>
        ) : (
          <div>
            {/* Desktop Table: Layout Fixed */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs table-fixed">
                <colgroup>
                  <col className="w-56" />
                  <col className="w-36" />
                  <col className="w-44" />
                  <col />
                </colgroup>
                <thead className="bg-sunken border-b border-line text-ink-2 font-semibold">
                  <tr>
                    <th className="py-3 px-4">Pasien</th>
                    <th className="py-3 px-4">Jenis Kontrol</th>
                    <th className="py-3 px-4">Tanggal Kontrol</th>
                    <th className="py-3 px-4">Nomor Telepon</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.items.map((item) => {
                    const detailHref = denganKembali(
                      `/bidan/pasien/${item.patientId}`,
                      `/bidan/jadwal?tab=kontrol&dari=${startDate}&sampai=${endDate}`,
                    );

                    return (
                      <tr
                        key={`${item.recordId}-${item.jenis}`}
                        className="hover:bg-sunken/40 transition-colors"
                      >
                        <td className="py-3 px-4 min-w-0">
                          <Link
                            href={detailHref}
                            className="font-semibold text-ink hover:text-teal-700 truncate block"
                          >
                            {item.patientNama}
                          </Link>
                          <span className="text-[11px] text-ink-2 tabular-nums">
                            RM {formatNomorRm(item.patientRmSeq)}
                          </span>
                        </td>
                        <td className="py-3 px-4 min-w-0">
                          {item.jenis === "KB" ? (
                            <Badge variant="neutral">Kontrol KB</Badge>
                          ) : (
                            <Badge variant="neutral">Imunisasi</Badge>
                          )}
                        </td>
                        <td className="py-3 px-4 font-medium text-ink tabular-nums min-w-0">
                          {formatTanggal(item.tanggalKontrol)}
                        </td>
                        <td className="py-3 px-4 text-ink-2 tabular-nums min-w-0">
                          {item.patientTelepon ? (
                            <a
                              href={`tel:${item.patientTelepon}`}
                              className="inline-flex items-center gap-1.5 hover:text-teal-700"
                            >
                              <Phone size={13} aria-hidden />
                              <span>{item.patientTelepon}</span>
                            </a>
                          ) : (
                            <span className="text-ink-2/40">-</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile View: Kartu Bertumpuk Ramping */}
            <div className="divide-y divide-line md:hidden">
              {data.items.map((item) => {
                const detailHref = denganKembali(
                  `/bidan/pasien/${item.patientId}`,
                  `/bidan/jadwal?tab=kontrol&dari=${startDate}&sampai=${endDate}`,
                );

                return (
                  <div
                    key={`${item.recordId}-${item.jenis}`}
                    className="p-4 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <Link
                          href={detailHref}
                          className="font-semibold text-sm text-ink hover:text-teal-700 truncate block"
                        >
                          {item.patientNama}
                        </Link>
                        <span className="text-xs text-ink-2 tabular-nums">
                          RM {formatNomorRm(item.patientRmSeq)}
                        </span>
                      </div>
                      <div className="shrink-0">
                        {item.jenis === "KB" ? (
                          <Badge variant="neutral">KB</Badge>
                        ) : (
                          <Badge variant="neutral">Imunisasi</Badge>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs text-ink-2 pt-1 border-t border-line/40">
                      <div className="flex items-center gap-1.5 text-ink font-medium">
                        <Calendar size={13} aria-hidden />
                        <span>{formatTanggal(item.tanggalKontrol)}</span>
                      </div>
                      {item.patientTelepon && (
                        <a
                          href={`tel:${item.patientTelepon}`}
                          className="inline-flex items-center gap-1 text-teal-700 font-semibold"
                        >
                          <Phone size={12} aria-hidden />
                          <span>Hubungi</span>
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {data.totalPages > 1 && (
        <div className="pt-1">
          <Pagination
            halaman={data.page}
            totalHalaman={data.totalPages}
            paramName="page"
          />
        </div>
      )}
    </div>
  );
}
