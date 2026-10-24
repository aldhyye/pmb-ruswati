"use client";

import { formatTanggal } from "@/lib/format";
import { hitungUsia, formatUsia } from "@/lib/usia";
import { Pagination } from "@/components/list/Pagination";
import { ResultSummary } from "@/components/list/ResultSummary";
import { DateRangeFilter } from "@/components/list/DateRangeFilter";
import { FilterBar } from "@/components/list/FilterBar";
import { EmptyState } from "@/components/list/EmptyState";
import type { PaginasiResult } from "@/lib/paginasi";
import { usePathname, useRouter } from "next/navigation";

export interface GrowthRecordItem {
  id: string;
  tanggal: Date | string;
  beratBadanKg?: number | null;
  tinggiBadanCm?: number | null;
  lingkarKepalaCm?: number | null;
  tanggalBerikutnya?: Date | string | null;
  doses: Array<{
    jenisVaksin: string;
    dosisKe?: number | null;
  }>;
}

interface PatientGrowthTabProps {
  patientBirthDate: Date | string;
  growthRecords: GrowthRecordItem[];
  total: number;
  paginasi: PaginasiResult;
  currentDari?: string;
  currentSampai?: string;
}

function formatDecimalId(val?: number | null): string {
  if (val === undefined || val === null) return "-";
  return String(val).replace(".", ",");
}

export function PatientGrowthTab({
  patientBirthDate,
  growthRecords,
  total,
  paginasi,
  currentDari = "",
  currentSampai = "",
}: PatientGrowthTabProps) {
  const router = useRouter();
  const pathname = usePathname();

  const activeCount = currentDari || currentSampai ? 1 : 0;

  const resetFilter = () => {
    router.push(pathname);
  };

  return (
    <div className="space-y-4 py-2">
      {/* Filter Bar: Rentang Tanggal */}
      <FilterBar activeCount={activeCount} onReset={resetFilter}>
        <DateRangeFilter
          currentDari={currentDari}
          currentSampai={currentSampai}
        />
      </FilterBar>

      {/* Ringkasan Jumlah */}
      <div className="flex items-center justify-between pt-1">
        <ResultSummary
          dari={paginasi.dari}
          sampai={paginasi.sampai}
          total={total}
          entityName="catatan tumbuh kembang"
        />
      </div>

      {total === 0 ? (
        <EmptyState
          pesan="Tidak ada catatan tumbuh kembang pada periode ini."
          subpesan="Atur ulang filter rentang tanggal untuk melihat data lainnya."
          onReset={resetFilter}
        />
      ) : (
        <div className="bg-card border border-line rounded-xl overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-line">
            <h3 className="text-base font-semibold text-ink">
              Riwayat Tumbuh Kembang & Imunisasi
            </h3>
            <p className="text-xs text-ink-2 mt-0.5">
              Pemantauan berat badan, panjang/tinggi badan, lingkar kepala, dan vaksinasi anak.
            </p>
          </div>

          {/* Tampilan Desktop: Tabel */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-sunken border-b border-line text-ink-2 font-medium">
                  <th className="py-3 px-4">Tanggal</th>
                  <th className="py-3 px-4">Usia</th>
                  <th className="py-3 px-4 tabular-nums">Berat (BB)</th>
                  <th className="py-3 px-4 tabular-nums">Panjang/Tinggi</th>
                  <th className="py-3 px-4 tabular-nums">Lingkar Kepala</th>
                  <th className="py-3 px-4">Vaksin Diberikan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {growthRecords.map((item) => {
                  const usiaObj = hitungUsia(patientBirthDate, item.tanggal);
                  const usiaLabel = formatUsia(usiaObj);
                  const vaksinText =
                    item.doses.length > 0
                      ? item.doses
                          .map((d) => `${d.jenisVaksin}${d.dosisKe ? ` ${d.dosisKe}` : ""}`)
                          .join(", ")
                      : "Hanya penimbangan";

                  return (
                    <tr key={item.id} className="hover:bg-sunken/40 transition-colors">
                      <td className="py-3 px-4 font-medium text-ink tabular-nums">
                        {formatTanggal(item.tanggal)}
                      </td>
                      <td className="py-3 px-4 text-ink-2">{usiaLabel}</td>
                      <td className="py-3 px-4 font-semibold text-ink tabular-nums">
                        {item.beratBadanKg ? `${formatDecimalId(item.beratBadanKg)} kg` : "-"}
                      </td>
                      <td className="py-3 px-4 text-ink tabular-nums">
                        {item.tinggiBadanCm ? `${formatDecimalId(item.tinggiBadanCm)} cm` : "-"}
                      </td>
                      <td className="py-3 px-4 text-ink tabular-nums">
                        {item.lingkarKepalaCm ? `${formatDecimalId(item.lingkarKepalaCm)} cm` : "-"}
                      </td>
                      <td className="py-3 px-4 text-ink">{vaksinText}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Tampilan Mobile: Kartu Ringkas */}
          <div className="sm:hidden divide-y divide-line">
            {growthRecords.map((item) => {
              const usiaObj = hitungUsia(patientBirthDate, item.tanggal);
              const usiaLabel = formatUsia(usiaObj);
              const vaksinText =
                item.doses.length > 0
                  ? item.doses
                      .map((d) => `${d.jenisVaksin}${d.dosisKe ? ` ${d.dosisKe}` : ""}`)
                      .join(", ")
                  : "Hanya penimbangan";

              return (
                <div key={item.id} className="p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-ink">
                      {formatTanggal(item.tanggal)}
                    </span>
                    <span className="text-ink-2">{usiaLabel}</span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs py-1.5 px-2.5 bg-sunken/60 rounded-lg">
                    <div>
                      <span className="block text-[10px] text-ink-2">BB</span>
                      <span className="font-semibold text-ink tabular-nums">
                        {item.beratBadanKg ? `${formatDecimalId(item.beratBadanKg)} kg` : "-"}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-ink-2">PB / TB</span>
                      <span className="font-semibold text-ink tabular-nums">
                        {item.tinggiBadanCm ? `${formatDecimalId(item.tinggiBadanCm)} cm` : "-"}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-ink-2">LK</span>
                      <span className="font-semibold text-ink tabular-nums">
                        {item.lingkarKepalaCm ? `${formatDecimalId(item.lingkarKepalaCm)} cm` : "-"}
                      </span>
                    </div>
                  </div>

                  <div className="text-xs">
                    <span className="text-ink-2">Vaksin: </span>
                    <span className="font-medium text-ink">{vaksinText}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Paginasi Tumbuh Kembang */}
          {paginasi.totalHalaman > 1 && (
            <div className="p-4 border-t border-line">
              <Pagination
                halaman={paginasi.halaman}
                totalHalaman={paginasi.totalHalaman}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
