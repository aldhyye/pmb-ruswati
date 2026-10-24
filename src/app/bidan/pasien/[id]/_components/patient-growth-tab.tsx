"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { formatTanggal } from "@/lib/format";
import { hitungUsia, formatUsia } from "@/lib/usia";
import { DataPanel } from "@/components/list/data-panel";
import { EmptyState } from "@/components/list/EmptyState";
import { formatLabelPeriode } from "@/lib/periode-label";
import type { PaginasiResult } from "@/lib/paginasi";
import type { ActiveChipItem } from "@/components/list/active-filter-chips";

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
  const searchParams = useSearchParams();

  const isDateFiltered = Boolean(currentDari || currentSampai);

  const activeChips: ActiveChipItem[] = isDateFiltered
    ? [
        {
          key: "periode",
          label: `Periode: ${formatLabelPeriode(currentDari, currentSampai)}`,
          onRemove: () => {
            const params = new URLSearchParams(searchParams.toString());
            params.delete("dari");
            params.delete("sampai");
            params.delete("hal");
            router.push(`${pathname}?${params.toString()}`);
          },
        },
      ]
    : [];

  const handleResetAll = () => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("dari");
    params.delete("sampai");
    params.delete("hal");
    const q = params.toString();
    router.push(q ? `${pathname}?${q}` : pathname);
  };

  return (
    <div className="py-2">
      <DataPanel
        title="Riwayat Tumbuh Kembang & Imunisasi"
        description="Pemantauan berat badan, panjang/tinggi badan, lingkar kepala, dan vaksinasi anak."
        toolbarInline
        enablePeriode
        currentDari={currentDari}
        currentSampai={currentSampai}
        activeChips={activeChips}
        onResetAll={handleResetAll}
        paginasi={paginasi}
        entityName="catatan tumbuh kembang"
      >
        {total === 0 ? (
          <div className="p-6">
            <EmptyState
              message="Tidak ada catatan tumbuh kembang pada periode ini."
              onReset={activeChips.length > 0 ? handleResetAll : undefined}
            />
          </div>
        ) : (
          <div>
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
                            .map(
                              (d) =>
                                `${d.jenisVaksin}${d.dosisKe ? ` ${d.dosisKe}` : ""}`,
                            )
                            .join(", ")
                        : "Hanya penimbangan";

                    return (
                      <tr
                        key={item.id}
                        className="hover:bg-sunken/40 transition-colors"
                      >
                        <td className="py-3 px-4 font-medium text-ink tabular-nums">
                          {formatTanggal(item.tanggal)}
                        </td>
                        <td className="py-3 px-4 text-ink-2">{usiaLabel}</td>
                        <td className="py-3 px-4 font-semibold text-ink tabular-nums">
                          {item.beratBadanKg
                            ? `${formatDecimalId(item.beratBadanKg)} kg`
                            : "-"}
                        </td>
                        <td className="py-3 px-4 text-ink tabular-nums">
                          {item.tinggiBadanCm
                            ? `${formatDecimalId(item.tinggiBadanCm)} cm`
                            : "-"}
                        </td>
                        <td className="py-3 px-4 text-ink tabular-nums">
                          {item.lingkarKepalaCm
                            ? `${formatDecimalId(item.lingkarKepalaCm)} cm`
                            : "-"}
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
                        .map(
                          (d) =>
                            `${d.jenisVaksin}${d.dosisKe ? ` ${d.dosisKe}` : ""}`,
                        )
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
                          {item.beratBadanKg
                            ? `${formatDecimalId(item.beratBadanKg)} kg`
                            : "-"}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] text-ink-2">
                          PB / TB
                        </span>
                        <span className="font-semibold text-ink tabular-nums">
                          {item.tinggiBadanCm
                            ? `${formatDecimalId(item.tinggiBadanCm)} cm`
                            : "-"}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] text-ink-2">LK</span>
                        <span className="font-semibold text-ink tabular-nums">
                          {item.lingkarKepalaCm
                            ? `${formatDecimalId(item.lingkarKepalaCm)} cm`
                            : "-"}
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
          </div>
        )}
      </DataPanel>
    </div>
  );
}
