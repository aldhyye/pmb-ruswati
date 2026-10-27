"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type {
  ClientLaporanDefinisi,
  LaporanDataResult,
  LaporanFilter,
} from "@/lib/laporan/types";
import { LaporanStatCards } from "./laporan-stat-cards";
import { LaporanFilterBar } from "./laporan-filter-bar";
import { LaporanTableDesktop } from "./laporan-table-desktop";
import { LaporanListMobile } from "./laporan-list-mobile";
import { EmptyState } from "@/components/list/EmptyState";

interface LaporanViewProps {
  laporan: ClientLaporanDefinisi;
  dataResult: LaporanDataResult<unknown>;
  currentFilter: LaporanFilter;
  currentPage: number;
  pageSize: number;
}

export function LaporanView({
  laporan,
  dataResult,
  currentFilter,
  currentPage,
  pageSize,
}: LaporanViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const totalPages = Math.max(1, Math.ceil(dataResult.totalRows / pageSize));
  const startIndex = (currentPage - 1) * pageSize;

  const goToPage = (p: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", String(p));
    router.push(`?${params.toString()}`);
  };

  return (
    <div className="space-y-5">
      {/* Kartu Ringkasan Angka */}
      <LaporanStatCards cards={dataResult.cards} />

      {/* Bar Filter & Ekspor */}
      <LaporanFilterBar
        laporan={laporan}
        currentFilter={currentFilter}
        periodeResolved={dataResult.periode}
      />

      {/* Kontainer Data Tabel */}
      <div className="bg-card border border-line rounded-xl overflow-hidden">
        <div className="p-4 border-b border-line flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-ink">
              Rincian Data ({dataResult.totalRows} baris)
            </h2>
            <p className="text-xs text-ink-2">
              Periode {dataResult.periode.label}
            </p>
          </div>

          {dataResult.totalRows > 0 && (
            <div className="text-xs text-ink-2">
              Menampilkan{" "}
              <span className="font-medium text-ink">
                {startIndex + 1} -{" "}
                {Math.min(startIndex + pageSize, dataResult.totalRows)}
              </span>{" "}
              dari{" "}
              <span className="font-medium text-ink">
                {dataResult.totalRows}
              </span>
            </div>
          )}
        </div>

        {dataResult.rows.length === 0 ? (
          <div className="p-8">
            <EmptyState
              message={`Tidak ada data ${laporan.judul.toLowerCase()} pada periode ${dataResult.periode.label}.`}
            />
          </div>
        ) : (
          <>
            <LaporanTableDesktop
              laporan={laporan}
              rows={dataResult.rows}
              startIndex={startIndex}
            />
            <LaporanListMobile
              laporan={laporan}
              rows={dataResult.rows}
              startIndex={startIndex}
            />

            {/* Kontrol Paginasi */}
            {totalPages > 1 && (
              <div className="p-3 bg-sunken/40 border-t border-line flex items-center justify-between">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => goToPage(currentPage - 1)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-line bg-card text-xs font-medium text-ink hover:bg-sunken disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft size={16} aria-hidden />
                  <span>Sebelumnya</span>
                </button>

                <span className="text-xs text-ink-2">
                  Halaman <span className="font-medium text-ink">{currentPage}</span> dari{" "}
                  <span className="font-medium text-ink">{totalPages}</span>
                </span>

                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => goToPage(currentPage + 1)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-line bg-card text-xs font-medium text-ink hover:bg-sunken disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <span>Berikutnya</span>
                  <ChevronRight size={16} aria-hidden />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
