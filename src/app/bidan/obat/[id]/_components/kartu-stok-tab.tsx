"use client";

import React from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import type { GetKartuStokResult } from "@/lib/queries/kartu-stok";
import { KartuStokSummaryCard } from "./kartu-stok-summary-card";
import { KartuStokTable } from "./kartu-stok-table";
import { FilterBar } from "@/components/list/FilterBar";
import { DateRangeFilter } from "@/components/list/DateRangeFilter";
import { ResultSummary } from "@/components/list/ResultSummary";
import { Pagination } from "@/components/list/Pagination";
import { EmptyState } from "@/components/list/EmptyState";
import { Download } from "lucide-react";
import { presetPeriode } from "@/lib/periode";

interface KartuStokTabProps {
  medicineId: string;
  satuan: string;
  data: GetKartuStokResult;
}

export function KartuStokTab({ medicineId, satuan, data }: KartuStokTabProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const default30 = presetPeriode("30-hari");
  const isDateFiltered =
    data.dari !== default30.dari || data.sampai !== default30.sampai;
  const isTipeFiltered = data.tipeAktif !== "SEMUA";
  const isAlasanFiltered = data.alasanAktif !== "SEMUA";

  let activeCount = 0;
  if (isDateFiltered) activeCount += 1;
  if (isTipeFiltered) activeCount += 1;
  if (isAlasanFiltered) activeCount += 1;

  const updateParam = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (!value || value === "SEMUA") {
      params.delete(key);
    } else {
      params.set(key, value);
    }
    params.set("hal", "1");
    router.push(`${pathname}?${params.toString()}`);
  };

  const handleReset = () => {
    const params = new URLSearchParams();
    params.set("tab", "kartu-stok");
    router.push(`${pathname}?${params.toString()}`);
  };

  const csvDownloadUrl = `/api/kartu-stok/unduh?id=${medicineId}&dari=${data.dari}&sampai=${data.sampai}${
    data.tipeAktif !== "SEMUA" ? `&tipe=${data.tipeAktif}` : ""
  }${data.alasanAktif !== "SEMUA" ? `&alasan=${data.alasanAktif}` : ""}`;

  return (
    <div className="space-y-4">
      {/* Kartu Ringkasan & Verifikasi Integritas */}
      <KartuStokSummaryCard
        summary={data.summary}
        satuan={satuan}
        isInconsistent={data.isInconsistent}
        stokTercatat={data.stokTercatat}
      />

      {/* Filter Bar & Tombol Unduh CSV */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <FilterBar activeCount={activeCount} onReset={handleReset}>
          <div className="flex flex-wrap items-center gap-3">
            <DateRangeFilter defaultPreset="30-hari" />

            {/* Filter Tipe */}
            <select
              aria-label="Filter tipe mutasi"
              value={data.tipeAktif}
              onChange={(e) => updateParam("tipe", e.target.value)}
              className="h-10 px-3 rounded-lg border border-line bg-card text-xs font-medium text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
            >
              <option value="SEMUA">Semua Tipe</option>
              <option value="MASUK">Masuk</option>
              <option value="KELUAR">Keluar</option>
            </select>

            {/* Filter Alasan */}
            <select
              aria-label="Filter alasan mutasi"
              value={data.alasanAktif}
              onChange={(e) => updateParam("alasan", e.target.value)}
              className="h-10 px-3 rounded-lg border border-line bg-card text-xs font-medium text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
            >
              <option value="SEMUA">Semua Alasan</option>
              <option value="STOK_AWAL">Stok Awal</option>
              <option value="PEMBELIAN">Pembelian</option>
              <option value="PEMAKAIAN_PASIEN">Resep Pasien</option>
              <option value="KOREKSI">Koreksi Stok</option>
              <option value="RUSAK_KEDALUWARSA">Rusak / Kedaluwarsa</option>
            </select>
          </div>
        </FilterBar>

        {/* Tombol Unduh CSV */}
        <a
          href={csvDownloadUrl}
          download
          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-lg border border-line bg-card hover:bg-sunken text-xs font-semibold text-ink transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
        >
          <Download size={15} aria-hidden />
          <span>Unduh CSV</span>
        </a>
      </div>

      {/* Tabel Mutasi atau Keadaan Kosong */}
      {data.items.length === 0 ? (
        <EmptyState
          message="Tidak ada mutasi kartu stok pada periode ini."
          onReset={activeCount > 0 ? handleReset : undefined}
        />
      ) : (
        <div className="space-y-3">
          <ResultSummary
            total={data.paginasi.total}
            dari={data.paginasi.dari}
            sampai={data.paginasi.sampai}
          />
          <KartuStokTable items={data.items} satuan={satuan} />
          <Pagination
            halaman={data.paginasi.halaman}
            totalHalaman={data.paginasi.totalHalaman}
          />
        </div>
      )}
    </div>
  );
}
