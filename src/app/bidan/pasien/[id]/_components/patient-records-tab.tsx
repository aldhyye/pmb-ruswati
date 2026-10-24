"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { TimelineItem } from "@/components/patient/TimelineItem";
import { Pagination } from "@/components/list/Pagination";
import { ResultSummary } from "@/components/list/ResultSummary";
import { DateRangeFilter } from "@/components/list/DateRangeFilter";
import { FilterBar } from "@/components/list/FilterBar";
import { EmptyState } from "@/components/list/EmptyState";
import type {
  RecordsMonthGroup,
  FilterJenisKunjungan,
} from "@/lib/queries/riwayat";
import type { PaginasiResult } from "@/lib/paginasi";

interface PatientRecordsTabProps {
  patientId: string;
  groups: RecordsMonthGroup[];
  total: number;
  paginasi: PaginasiResult;
  currentJenis?: FilterJenisKunjungan | string;
  currentDari?: string;
  currentSampai?: string;
}

const JENIS_OPTIONS: { id: FilterJenisKunjungan; label: string }[] = [
  { id: "SEMUA", label: "Semua Jenis" },
  { id: "ANC", label: "ANC" },
  { id: "IMUNISASI", label: "Imunisasi" },
  { id: "KB", label: "KB" },
  { id: "UMUM", label: "Umum" },
];

export function PatientRecordsTab({
  patientId,
  groups,
  total,
  paginasi,
  currentJenis = "SEMUA",
  currentDari = "",
  currentSampai = "",
}: PatientRecordsTabProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Hitung jumlah filter non-default aktif
  let activeCount = 0;
  if (currentJenis && currentJenis !== "SEMUA") activeCount += 1;
  if (currentDari || currentSampai) activeCount += 1;

  const handleJenisChange = (jenis: FilterJenisKunjungan) => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("hal");
    if (jenis === "SEMUA") {
      params.delete("jenis");
    } else {
      params.set("jenis", jenis);
    }
    const q = params.toString();
    router.push(q ? `${pathname}?${q}` : pathname);
  };

  const resetAllFilters = () => {
    router.push(pathname);
  };

  return (
    <div className="space-y-4 py-2">
      {/* Filter Bar: Jenis Kunjungan & Rentang Tanggal */}
      <FilterBar activeCount={activeCount} onReset={resetAllFilters}>
        <div className="space-y-3">
          {/* Chip Filter Jenis */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-ink-2 mr-1">
              Jenis:
            </span>
            {JENIS_OPTIONS.map((opt) => {
              const isActive =
                (!currentJenis && opt.id === "SEMUA") ||
                currentJenis === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleJenisChange(opt.id)}
                  className={`px-3 py-1 rounded-full text-xs border transition-colors ${
                    isActive
                      ? "bg-teal-700 text-white border-teal-700 font-semibold"
                      : "bg-white text-ink border-line hover:bg-sunken"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* DateRangeFilter */}
          <DateRangeFilter
            currentDari={currentDari}
            currentSampai={currentSampai}
          />
        </div>
      </FilterBar>

      {/* Ringkasan Hasil Paginasi */}
      <div className="flex items-center justify-between pt-1">
        <ResultSummary
          dari={paginasi.dari}
          sampai={paginasi.sampai}
          total={total}
          entityName="kunjungan"
        />
      </div>

      {/* Daftar Kunjungan Terkelompok per Bulan */}
      {total === 0 ? (
        <EmptyState
          pesan="Tidak ada kunjungan pada filter atau periode ini."
          subpesan="Coba ubah filter jenis kunjungan atau atur ulang rentang tanggal."
          onReset={resetAllFilters}
        />
      ) : (
        <div className="space-y-6 pt-1">
          {groups.map((group) => (
            <div key={group.bulanTahun} className="space-y-3">
              {/* Judul Bulan */}
              <div className="sticky top-0 z-10 py-1 bg-paper/95 backdrop-blur-sm">
                <span className="inline-block px-3 py-1 text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-200 rounded-lg">
                  {group.bulanTahun}
                </span>
              </div>

              {/* Baris Timeline dalam Bulan */}
              <div className="space-y-2">
                {group.records.map((rec, idx) => (
                  <TimelineItem
                    key={rec.id}
                    record={rec}
                    patientId={patientId}
                    isFirst={idx === 0}
                  />
                ))}
              </div>
            </div>
          ))}

          {/* Paginasi Server-side */}
          <Pagination
            halaman={paginasi.halaman}
            totalHalaman={paginasi.totalHalaman}
          />
        </div>
      )}
    </div>
  );
}
