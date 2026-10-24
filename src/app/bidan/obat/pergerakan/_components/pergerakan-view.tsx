"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { GetGlobalPergerakanResult } from "@/lib/queries/pergerakan-stok";
import { PergerakanTable } from "./pergerakan-table";
import { FilterBar } from "@/components/list/FilterBar";
import { DateRangeFilter } from "@/components/list/DateRangeFilter";
import { ResultSummary } from "@/components/list/ResultSummary";
import { Pagination } from "@/components/list/Pagination";
import { EmptyState } from "@/components/list/EmptyState";
import { Search, Download, ArrowLeft } from "lucide-react";
import { presetPeriode } from "@/lib/periode";

interface PergerakanViewProps {
  data: GetGlobalPergerakanResult;
}

export function PergerakanView({ data }: PergerakanViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [searchValue, setSearchValue] = useState(data.q || "");

  const default30 = presetPeriode("30-hari");
  const isDateFiltered =
    data.dari !== default30.dari || data.sampai !== default30.sampai;
  const isSearchFiltered = Boolean(data.q);
  const isTipeFiltered = data.tipeAktif !== "SEMUA";
  const isAlasanFiltered = data.alasanAktif !== "SEMUA";

  let activeCount = 0;
  if (isDateFiltered) activeCount += 1;
  if (isSearchFiltered) activeCount += 1;
  if (isTipeFiltered) activeCount += 1;
  if (isAlasanFiltered) activeCount += 1;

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
    router.push(`/bidan/obat/pergerakan?${params.toString()}`);
  };

  const updateParam = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (!value || value === "SEMUA") {
      params.delete(key);
    } else {
      params.set(key, value);
    }
    params.set("hal", "1");
    router.push(`/bidan/obat/pergerakan?${params.toString()}`);
  };

  const handleReset = () => {
    router.push("/bidan/obat/pergerakan");
    setSearchValue("");
  };

  const csvDownloadUrl = `/api/kartu-stok/unduh?dari=${data.dari}&sampai=${data.sampai}${
    data.q ? `&q=${encodeURIComponent(data.q)}` : ""
  }${data.tipeAktif !== "SEMUA" ? `&tipe=${data.tipeAktif}` : ""}${
    data.alasanAktif !== "SEMUA" ? `&alasan=${data.alasanAktif}` : ""
  }`;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      {/* Tombol Kembali & Header */}
      <div>
        <Link
          href="/bidan/obat"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-800 mb-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded"
        >
          <ArrowLeft size={14} aria-hidden />
          <span>Kembali ke Inventaris Obat</span>
        </Link>
        <h1 className="text-xl sm:text-2xl font-semibold text-ink">
          Riwayat Pergerakan Stok Obat
        </h1>
        <p className="text-xs sm:text-sm text-ink-2 mt-1">
          Seluruh riwayat mutasi masuk, keluar, resep pasien, dan koreksi obat di PMB Ruswati
        </p>
      </div>

      {/* Filter Bar & Tombol Unduh CSV */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <FilterBar activeCount={activeCount} onReset={handleReset}>
          <div className="flex flex-col lg:flex-row lg:items-center gap-3 w-full">
            {/* Form Pencarian Obat */}
            <form onSubmit={handleSearchSubmit} className="relative min-w-[200px]">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-2 pointer-events-none"
                aria-hidden
              />
              <input
                type="search"
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                placeholder="Cari nama obat..."
                aria-label="Cari nama obat"
                className="w-full h-10 pl-9 pr-3 rounded-lg border border-line bg-card text-base text-ink placeholder:text-ink-2/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
              />
            </form>

            <div className="flex flex-wrap items-center gap-3">
              <DateRangeFilter defaultPreset="30-hari" />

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
          </div>
        </FilterBar>

        <a
          href={csvDownloadUrl}
          download
          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-lg border border-line bg-card hover:bg-sunken text-xs font-semibold text-ink transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
        >
          <Download size={15} aria-hidden />
          <span>Unduh CSV</span>
        </a>
      </div>

      {/* Konten Pergerakan atau Keadaan Kosong */}
      {data.items.length === 0 ? (
        <EmptyState
          message="Tidak ada pergerakan stok pada periode ini."
          onReset={activeCount > 0 ? handleReset : undefined}
        />
      ) : (
        <div className="space-y-4">
          <ResultSummary
            total={data.paginasi.total}
            dari={data.paginasi.dari}
            sampai={data.paginasi.sampai}
          />
          <PergerakanTable items={data.items} />
          <Pagination
            halaman={data.paginasi.halaman}
            totalHalaman={data.paginasi.totalHalaman}
          />
        </div>
      )}
    </div>
  );
}
