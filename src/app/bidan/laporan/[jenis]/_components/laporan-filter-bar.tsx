"use client";

import React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { FileSpreadsheet, FileText, RotateCcw } from "lucide-react";
import { FilterPeriodePopover } from "@/components/list/filter-periode-popover";
import type { ClientLaporanDefinisi, LaporanFilter, PeriodeResolved } from "@/lib/laporan/types";

interface LaporanFilterBarProps {
  laporan: ClientLaporanDefinisi;
  currentFilter: LaporanFilter;
  periodeResolved: PeriodeResolved;
}

export function LaporanFilterBar({
  laporan,
  currentFilter,
  periodeResolved,
}: LaporanFilterBarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const updateParam = (key: string, val: string | null) => {
    const params = new URLSearchParams(searchParams.toString());
    if (val === null || val === "" || val === "semua") {
      params.delete(key);
    } else {
      params.set(key, val);
    }
    params.delete("page");
    router.push(`?${params.toString()}`);
  };

  const handlePeriodApply = (dari?: string, sampai?: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (dari) {
      params.set("dari", dari);
    } else {
      params.delete("dari");
    }
    if (sampai) {
      params.set("sampai", sampai);
    } else {
      params.delete("sampai");
    }
    // Hapus parameter legacy bila ada
    params.delete("bulan");
    params.delete("tahun");
    params.delete("periodeTipe");
    params.delete("page");
    router.push(`?${params.toString()}`);
  };

  const handleReset = () => {
    router.push(`?`);
  };

  const isFiltered = Boolean(
    currentFilter.dari ||
      currentFilter.sampai ||
      currentFilter.jenisLayanan ||
      currentFilter.status ||
      currentFilter.metode ||
      currentFilter.tipeStok ||
      currentFilter.q,
  );

  const getExportUrl = (format: "pdf" | "xlsx") => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("jenis", laporan.id);
    params.set("format", format);
    if (!params.has("dari") && periodeResolved.dari) {
      params.set("dari", periodeResolved.dari);
    }
    if (!params.has("sampai") && periodeResolved.sampai) {
      params.set("sampai", periodeResolved.sampai);
    }
    return `/api/laporan/ekspor?${params.toString()}`;
  };

  // Kalimat ringkas filter aktif
  const ringkasanBagian: string[] = [laporan.judul, periodeResolved.label];
  if (currentFilter.jenisLayanan) ringkasanBagian.push(`Layanan: ${currentFilter.jenisLayanan}`);
  if (currentFilter.status) ringkasanBagian.push(`Status: ${currentFilter.status}`);
  if (currentFilter.metode) ringkasanBagian.push(`Metode: ${currentFilter.metode}`);
  if (currentFilter.tipeStok) ringkasanBagian.push(`Stok: ${currentFilter.tipeStok}`);
  if (currentFilter.q) ringkasanBagian.push(`Pencarian: "${currentFilter.q}"`);

  const kalimatRingkas = ringkasanBagian.join(", ");

  return (
    <div className="space-y-2">
      {/* 1. Baris Filter Ringkas Tunggal: [Periode ▾] [Filter Khusus] [Reset] [Ekspor] */}
      <div className="bg-card border border-line rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Kontrol Filter: Satu Baris Rapi */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Dropdown Periode Standar Dua Kolom (Bulan ini bawaan) */}
          <FilterPeriodePopover
            currentDari={currentFilter.dari}
            currentSampai={currentFilter.sampai}
            defaultPreset="bulan-ini"
            onApply={handlePeriodApply}
          />

          {/* Filter Khusus Relevan 1: Jenis Layanan (Kunjungan) */}
          {laporan.id === "kunjungan-bulanan" && (
            <select
              aria-label="Filter jenis layanan"
              value={currentFilter.jenisLayanan || "semua"}
              onChange={(e) => updateParam("jenisLayanan", e.target.value)}
              className="h-10 min-h-10 px-2.5 bg-paper border border-line rounded-lg text-xs font-medium text-ink focus:outline-none focus:ring-2 focus:ring-teal-700"
            >
              <option value="semua">Semua Layanan</option>
              <option value="ANC">Kehamilan (ANC)</option>
              <option value="IMUNISASI">Imunisasi</option>
              <option value="KB">Keluarga Berencana</option>
              <option value="UMUM">Pemeriksaan Umum</option>
            </select>
          )}

          {/* Filter Khusus: Metode KB */}
          {laporan.id === "kb" && (
            <select
              aria-label="Filter metode KB"
              value={currentFilter.metode || "semua"}
              onChange={(e) => updateParam("metode", e.target.value)}
              className="h-10 min-h-10 px-2.5 bg-paper border border-line rounded-lg text-xs font-medium text-ink focus:outline-none focus:ring-2 focus:ring-teal-700"
            >
              <option value="semua">Semua Metode</option>
              <option value="Suntik 1 Bulan">Suntik 1 Bulan</option>
              <option value="Suntik 3 Bulan">Suntik 3 Bulan</option>
              <option value="Pil">Pil</option>
              <option value="IUD">IUD</option>
              <option value="Implan">Implan</option>
              <option value="Kondom">Kondom</option>
            </select>
          )}

          {/* Filter Khusus: Tipe Stok */}
          {laporan.id === "stok-obat" && (
            <select
              aria-label="Filter status stok"
              value={currentFilter.tipeStok || "semua"}
              onChange={(e) => updateParam("tipeStok", e.target.value)}
              className="h-10 min-h-10 px-2.5 bg-paper border border-line rounded-lg text-xs font-medium text-ink focus:outline-none focus:ring-2 focus:ring-teal-700"
            >
              <option value="semua">Semua Stok</option>
              <option value="menipis">Stok Menipis</option>
              <option value="kedaluwarsa">Akan/Sudah Kedaluwarsa</option>
            </select>
          )}

          {/* Filter Khusus: Status Pasien */}
          {laporan.id === "pasien" && (
            <select
              aria-label="Filter status pasien"
              value={currentFilter.status || "semua"}
              onChange={(e) => updateParam("status", e.target.value)}
              className="h-10 min-h-10 px-2.5 bg-paper border border-line rounded-lg text-xs font-medium text-ink focus:outline-none focus:ring-2 focus:ring-teal-700"
            >
              <option value="semua">Semua Status</option>
              <option value="aktif">Aktif</option>
              <option value="nonaktif">Nonaktif</option>
            </select>
          )}

          {/* Filter Khusus: Status Janji */}
          {laporan.id === "janji" && (
            <select
              aria-label="Filter status janji"
              value={currentFilter.status || "semua"}
              onChange={(e) => updateParam("status", e.target.value)}
              className="h-10 min-h-10 px-2.5 bg-paper border border-line rounded-lg text-xs font-medium text-ink focus:outline-none focus:ring-2 focus:ring-teal-700"
            >
              <option value="semua">Semua Status</option>
              <option value="menunggu">Menunggu</option>
              <option value="dikonfirmasi">Dikonfirmasi</option>
              <option value="selesai">Selesai</option>
              <option value="ditolak">Ditolak</option>
              <option value="batal">Batal</option>
            </select>
          )}

          {/* Tombol Atur Ulang jika ada filter non-default */}
          {isFiltered && (
            <button
              type="button"
              onClick={handleReset}
              className="h-10 min-h-10 px-2.5 text-xs text-ink-2 hover:text-ink hover:bg-sunken rounded-lg transition-colors inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw size={13} aria-hidden />
              <span>Reset</span>
            </button>
          )}
        </div>

        {/* Tombol Ekspor Rapi: PDF & Excel */}
        <div className="flex items-center gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-line/60">
          <a
            href={getExportUrl("pdf")}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-danger bg-danger/10 hover:bg-danger/20 rounded-lg border border-danger/30 transition-colors min-h-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger"
          >
            <FileText size={15} aria-hidden />
            <span>Unduh PDF</span>
          </a>

          <a
            href={getExportUrl("xlsx")}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-lg border border-teal-200 transition-colors min-h-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
          >
            <FileSpreadsheet size={15} aria-hidden />
            <span>Unduh Excel</span>
          </a>
        </div>
      </div>

      {/* 2. Kalimat Ringkas Filter Aktif */}
      <div className="px-1 text-xs text-ink-2">
        <span>Menampilkan: </span>
        <strong className="text-teal-800 font-semibold">{kalimatRingkas}</strong>
      </div>
    </div>
  );
}
