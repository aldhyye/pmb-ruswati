"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CalendarCheck2, Phone, Calendar } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { denganKembali } from "@/lib/navigasi";
import { formatNomorRm } from "@/lib/nomor-rm";
import { formatTanggal } from "@/lib/format";
import type { KontrolTerjadwalResult } from "@/lib/queries/jadwal";
import { Pagination } from "@/components/list/Pagination";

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
    <div className="space-y-4">
      {/* Filter Rentang Tanggal Kontrol */}
      <div className="bg-card border border-line rounded-xl p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xs font-semibold text-ink">
            Rentang Tanggal Kontrol Berikutnya
          </h2>
          <p className="text-[11px] text-ink-2 mt-0.5">
            Menampilkan jadwal kontrol KB (tanggal kembali) & imunisasi (tanggal berikutnya).
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-ink-2">Dari:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => handleDateChange("dari", e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-paper border border-line rounded-lg text-ink tabular-nums min-h-12 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-ink-2">Sampai:</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => handleDateChange("sampai", e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-paper border border-line rounded-lg text-ink tabular-nums min-h-12 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
            />
          </div>
        </div>
      </div>

      {/* Tabel Data Kontrol Terjadwal */}
      <div className="bg-card border border-line rounded-xl overflow-hidden">
        {data.items.length === 0 ? (
          <div className="p-10 text-center flex flex-col items-center justify-center">
            <CalendarCheck2 size={32} className="text-ink-2/40 mb-2" aria-hidden />
            <p className="text-xs sm:text-sm font-medium text-ink">
              Tidak ada jadwal kontrol pada rentang tanggal ini
            </p>
            <p className="text-[11px] text-ink-2 mt-0.5">
              Semua pasien KB dan imunisasi sudah berkunjung atau belum ada tanggal kontrol berikutnya.
            </p>
          </div>
        ) : (
          <div>
            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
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
                      <tr key={`${item.recordId}-${item.jenis}`} className="hover:bg-sunken/40 transition-colors">
                        <td className="py-3 px-4">
                          <Link
                            href={detailHref}
                            className="font-semibold text-ink hover:text-teal-700 block"
                          >
                            {item.patientNama}
                          </Link>
                          <span className="text-[11px] text-ink-2 tabular-nums">
                            {formatNomorRm(item.patientRmSeq)}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          {item.jenis === "KB" ? (
                            <Badge variant="neutral">Kontrol KB</Badge>
                          ) : (
                            <Badge variant="neutral">Imunisasi</Badge>
                          )}
                        </td>
                        <td className="py-3 px-4 font-medium text-ink tabular-nums">
                          {formatTanggal(item.tanggalKontrol)}
                        </td>
                        <td className="py-3 px-4 text-ink-2 tabular-nums">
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

            {/* Mobile View: Kartu Ramping */}
            <div className="divide-y divide-line md:hidden">
              {data.items.map((item) => {
                const detailHref = denganKembali(
                  `/bidan/pasien/${item.patientId}`,
                  `/bidan/jadwal?tab=kontrol&dari=${startDate}&sampai=${endDate}`,
                );

                return (
                  <div key={`${item.recordId}-${item.jenis}`} className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Link
                          href={detailHref}
                          className="font-semibold text-sm text-ink hover:text-teal-700 block"
                        >
                          {item.patientNama}
                        </Link>
                        <span className="text-xs text-ink-2 tabular-nums">
                          {formatNomorRm(item.patientRmSeq)}
                        </span>
                      </div>
                      <div>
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
        <Pagination
          halaman={data.page}
          totalHalaman={data.totalPages}
          paramName="page"
        />
      )}
    </div>
  );
}
