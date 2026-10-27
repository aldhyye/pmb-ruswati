"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { FileSpreadsheet, FileText } from "lucide-react";
import { DateField } from "@/components/DateField";
import type { ClientLaporanDefinisi, LaporanFilter } from "@/lib/laporan/types";
import { dapatkanBulanBerjalanWib } from "@/lib/laporan/periode";

interface LaporanFilterBarProps {
  laporan: ClientLaporanDefinisi;
  currentFilter: LaporanFilter;
}

export function LaporanFilterBar({
  laporan,
  currentFilter,
}: LaporanFilterBarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const periodeTipe = currentFilter.periodeTipe || "bulan";
  const bulanVal = currentFilter.bulan || dapatkanBulanBerjalanWib();
  const tahunVal = currentFilter.tahun || new Date().getFullYear();

  const updateParam = (key: string, val: string | null) => {
    const params = new URLSearchParams(searchParams.toString());
    if (val === null || val === "") {
      params.delete(key);
    } else {
      params.set(key, val);
    }
    params.delete("page"); // reset ke halaman 1 saat filter berubah
    router.push(`?${params.toString()}`);
  };

  const getExportUrl = (format: "pdf" | "xlsx") => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("jenis", laporan.id);
    params.set("format", format);
    return `/api/laporan/ekspor?${params.toString()}`;
  };

  return (
    <div className="bg-card border border-line rounded-xl p-4 space-y-4">
      {/* Baris 1: Mode Periode & Pilihan Tanggal/Bulan/Tahun */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex flex-wrap items-end gap-3">
          {/* Pemilih Tipe Periode */}
          <div>
            <label
              htmlFor="pilih-tipe-periode"
              className="block text-xs font-medium text-ink-2 mb-1"
            >
              Mode Periode
            </label>
            <select
              id="pilih-tipe-periode"
              value={periodeTipe}
              onChange={(e) => updateParam("periodeTipe", e.target.value)}
              className="h-10 px-3 bg-paper border border-line rounded-lg text-sm text-ink focus:outline-none focus:ring-2 focus:ring-teal-700"
            >
              <option value="bulan">Per Bulan</option>
              <option value="rentang">Rentang Tanggal</option>
              <option value="tahun">Per Tahun</option>
            </select>
          </div>

          {/* Form kontrol berdasarkan tipe */}
          {periodeTipe === "bulan" && (
            <div>
              <label
                htmlFor="input-bulan"
                className="block text-xs font-medium text-ink-2 mb-1"
              >
                Pilih Bulan
              </label>
              <input
                id="input-bulan"
                type="month"
                value={bulanVal}
                onChange={(e) => updateParam("bulan", e.target.value)}
                className="h-10 px-3 bg-paper border border-line rounded-lg text-sm text-ink focus:outline-none focus:ring-2 focus:ring-teal-700"
              />
            </div>
          )}

          {periodeTipe === "rentang" && (
            <div className="flex items-end gap-2">
              <DateField
                id="filter-dari"
                name="dari"
                label="Dari Tanggal"
                value={currentFilter.dari || ""}
                onChange={(e) => updateParam("dari", e.target.value)}
              />
              <DateField
                id="filter-sampai"
                name="sampai"
                label="Sampai Tanggal"
                value={currentFilter.sampai || ""}
                onChange={(e) => updateParam("sampai", e.target.value)}
              />
            </div>
          )}

          {periodeTipe === "tahun" && (
            <div>
              <label
                htmlFor="input-tahun"
                className="block text-xs font-medium text-ink-2 mb-1"
              >
                Pilih Tahun
              </label>
              <select
                id="input-tahun"
                value={tahunVal}
                onChange={(e) => updateParam("tahun", e.target.value)}
                className="h-10 px-3 bg-paper border border-line rounded-lg text-sm text-ink focus:outline-none focus:ring-2 focus:ring-teal-700"
              >
                {[2024, 2025, 2026, 2027, 2028].map((th) => (
                  <option key={th} value={th}>
                    Tahun {th}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Filter spesifik laporan */}
          {laporan.filterFields?.map((f) => (
            <div key={f.name}>
              <label
                htmlFor={`filter-${f.name}`}
                className="block text-xs font-medium text-ink-2 mb-1"
              >
                {f.label}
              </label>
              <select
                id={`filter-${f.name}`}
                value={String(currentFilter[f.name as keyof LaporanFilter] || "")}
                onChange={(e) => updateParam(f.name as string, e.target.value)}
                className="h-10 px-3 bg-paper border border-line rounded-lg text-sm text-ink focus:outline-none focus:ring-2 focus:ring-teal-700"
              >
                {f.options.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>

        {/* Tombol Ekspor PDF & Excel */}
        <div className="flex items-center gap-2 shrink-0">
          <a
            href={getExportUrl("pdf")}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 h-10 px-3.5 bg-paper hover:bg-sunken border border-line rounded-lg text-xs font-medium text-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
            title="Buka atau unduh dokumen cetak PDF format A4"
          >
            <FileText size={16} className="text-danger" aria-hidden />
            <span>Ekspor PDF</span>
          </a>

          <a
            href={getExportUrl("xlsx")}
            download
            className="inline-flex items-center justify-center gap-2 h-10 px-3.5 bg-teal-50 hover:bg-teal-50/80 border border-teal-700/30 rounded-lg text-xs font-medium text-teal-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
            title="Unduh berkas spreadsheet Microsoft Excel (.xlsx)"
          >
            <FileSpreadsheet size={16} className="text-teal-700" aria-hidden />
            <span>Ekspor Excel (.xlsx)</span>
          </a>
        </div>
      </div>
    </div>
  );
}
