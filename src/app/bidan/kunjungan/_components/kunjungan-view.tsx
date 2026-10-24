"use client";

import React, { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { RegisterKunjunganResult } from "@/lib/queries/kunjungan";
import { KunjunganSummaryChips } from "./kunjungan-summary-chips";
import { KunjunganTableDesktop } from "./kunjungan-table-desktop";
import { KunjunganListMobile } from "./kunjungan-list-mobile";
import { FilterBar } from "@/components/list/FilterBar";
import { DateRangeFilter } from "@/components/list/DateRangeFilter";
import { ResultSummary } from "@/components/list/ResultSummary";
import { Pagination } from "@/components/list/Pagination";
import { EmptyState } from "@/components/list/EmptyState";
import { Search } from "lucide-react";
import { getTodayJakartaYmd } from "@/lib/periode";

interface KunjunganViewProps {
  data: RegisterKunjunganResult;
}

export function KunjunganView({ data }: KunjunganViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [searchValue, setSearchValue] = useState(data.q || "");

  const today = getTodayJakartaYmd();
  const isDateFiltered = data.dari !== today || data.sampai !== today;
  const isJenisFiltered = data.jenisAktif !== "SEMUA";
  const isSearchFiltered = Boolean(data.q);

  let activeFilterCount = 0;
  if (isDateFiltered) activeFilterCount += 1;
  if (isJenisFiltered) activeFilterCount += 1;
  if (isSearchFiltered) activeFilterCount += 1;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams(searchParams.toString());
    const trimmed = searchValue.trim();
    if (trimmed) {
      params.set("q", trimmed);
    } else {
      params.delete("q");
    }
    params.set("hal", "1");
    router.push(`/bidan/kunjungan?${params.toString()}`);
  };

  const handleResetFilters = () => {
    router.push("/bidan/kunjungan");
    setSearchValue("");
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      {/* Judul Halaman */}
      <div>
        <h1 className="text-xl sm:text-2xl font-semibold text-ink">
          Register Kunjungan
        </h1>
        <p className="text-xs sm:text-sm text-ink-2 mt-1">
          Daftar seluruh pelayanan rekam medis pasien di PMB Ruswati
        </p>
      </div>

      {/* Ringkasan Jumlah per Jenis sebagai Chip Filter */}
      <KunjunganSummaryChips
        summary={data.summary}
        jenisAktif={data.jenisAktif}
      />

      {/* Bar Filter */}
      <FilterBar
        activeCount={activeFilterCount}
        onReset={handleResetFilters}
      >
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full">
          {/* Kolom Pencarian Nama atau RM */}
          <form
            onSubmit={handleSearchSubmit}
            className="relative flex-1 min-w-[240px]"
          >
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-2 pointer-events-none"
              aria-hidden
            />
            <input
              type="search"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder="Cari nama pasien atau no. RM..."
              aria-label="Cari nama pasien atau nomor rekam medis"
              className="w-full h-10 pl-9 pr-3 rounded-lg border border-line bg-card text-base text-ink placeholder:text-ink-2/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
            />
          </form>

          {/* Filter Periode Tanggal */}
          <div className="overflow-x-auto">
            <DateRangeFilter />
          </div>
        </div>
      </FilterBar>

      {/* Konten Kunjungan atau Kondisi Kosong */}
      {data.items.length === 0 ? (
        <EmptyState
          message="Tidak ada kunjungan pada periode ini."
          onReset={activeFilterCount > 0 ? handleResetFilters : undefined}
        />
      ) : (
        <div className="space-y-4">
          <ResultSummary
            total={data.paginasi.total}
            dari={data.paginasi.dari}
            sampai={data.paginasi.sampai}
          />

          <KunjunganTableDesktop items={data.items} />
          <KunjunganListMobile items={data.items} />

          <Pagination
            halaman={data.paginasi.halaman}
            totalHalaman={data.paginasi.totalHalaman}
          />
        </div>
      )}
    </div>
  );
}
