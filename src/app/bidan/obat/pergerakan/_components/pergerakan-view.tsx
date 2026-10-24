"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Download, ArrowLeft } from "lucide-react";
import type { GetGlobalPergerakanResult } from "@/lib/queries/pergerakan-stok";
import { PergerakanTable } from "./pergerakan-table";
import { DataPanel } from "@/components/list/data-panel";
import { EmptyState } from "@/components/list/EmptyState";
import { presetPeriode } from "@/lib/periode";
import { formatLabelPeriode } from "@/lib/periode-label";
import type { ActiveChipItem } from "@/components/list/active-filter-chips";

interface PergerakanViewProps {
  data: GetGlobalPergerakanResult;
}

export function PergerakanView({ data }: PergerakanViewProps) {
  const router = useRouter();

  const default30 = presetPeriode("30-hari");
  const isDateFiltered =
    data.dari !== default30.dari || data.sampai !== default30.sampai;
  const isSearchFiltered = Boolean(data.q);
  const isTipeFiltered = data.tipeAktif !== "SEMUA";
  const isAlasanFiltered = data.alasanAktif !== "SEMUA";

  const updateParam = (key: string, value: string) => {
    const params = new URLSearchParams(window.location.search);
    if (!value || value === "SEMUA") {
      params.delete(key);
    } else {
      params.set(key, value);
    }
    params.delete("hal");
    router.push(`/bidan/obat/pergerakan?${params.toString()}`);
  };

  const activeChips: ActiveChipItem[] = [];

  if (isSearchFiltered && data.q) {
    activeChips.push({
      key: "search",
      label: `Cari: "${data.q}"`,
      onRemove: () => updateParam("q", ""),
    });
  }

  if (isDateFiltered) {
    activeChips.push({
      key: "periode",
      label: `Periode: ${formatLabelPeriode(data.dari, data.sampai, "30-hari")}`,
      onRemove: () => {
        const params = new URLSearchParams(window.location.search);
        params.delete("dari");
        params.delete("sampai");
        params.delete("hal");
        router.push(`/bidan/obat/pergerakan?${params.toString()}`);
      },
    });
  }

  if (isTipeFiltered) {
    activeChips.push({
      key: "tipe",
      label: `Tipe: ${data.tipeAktif}`,
      onRemove: () => updateParam("tipe", ""),
    });
  }

  if (isAlasanFiltered) {
    activeChips.push({
      key: "alasan",
      label: `Alasan: ${data.alasanAktif}`,
      onRemove: () => updateParam("alasan", ""),
    });
  }

  const handleResetAll = () => {
    router.push("/bidan/obat/pergerakan");
  };

  const csvDownloadUrl = `/api/kartu-stok/unduh?dari=${data.dari}&sampai=${data.sampai}${
    data.q ? `&q=${encodeURIComponent(data.q)}` : ""
  }${data.tipeAktif !== "SEMUA" ? `&tipe=${data.tipeAktif}` : ""}${
    data.alasanAktif !== "SEMUA" ? `&alasan=${data.alasanAktif}` : ""
  }`;

  const extraToolbar = (
    <div className="flex items-center gap-2">
      <select
        aria-label="Filter tipe mutasi"
        value={data.tipeAktif}
        onChange={(e) => updateParam("tipe", e.target.value)}
        className="h-10 px-2.5 rounded-lg border border-line bg-card text-xs font-medium text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-10"
      >
        <option value="SEMUA">Semua Tipe</option>
        <option value="MASUK">Masuk</option>
        <option value="KELUAR">Keluar</option>
      </select>

      <select
        aria-label="Filter alasan mutasi"
        value={data.alasanAktif}
        onChange={(e) => updateParam("alasan", e.target.value)}
        className="h-10 px-2.5 rounded-lg border border-line bg-card text-xs font-medium text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-10"
      >
        <option value="SEMUA">Semua Alasan</option>
        <option value="STOK_AWAL">Stok Awal</option>
        <option value="PEMBELIAN">Pembelian</option>
        <option value="PEMAKAIAN_PASIEN">Resep Pasien</option>
        <option value="KOREKSI">Koreksi Stok</option>
        <option value="RUSAK_KEDALUWARSA">Rusak / Kedaluwarsa</option>
      </select>
    </div>
  );

  const extraMobileFilters = (
    <div className="space-y-3 pt-2 border-t border-line">
      <div className="space-y-1">
        <label className="text-xs font-semibold text-ink-2 block">
          Tipe Mutasi
        </label>
        <select
          value={data.tipeAktif}
          onChange={(e) => updateParam("tipe", e.target.value)}
          className="w-full h-9 px-2 text-xs rounded border border-line bg-card text-ink"
        >
          <option value="SEMUA">Semua Tipe</option>
          <option value="MASUK">Masuk</option>
          <option value="KELUAR">Keluar</option>
        </select>
      </div>

      <div className="space-y-1">
        <label className="text-xs font-semibold text-ink-2 block">
          Alasan Mutasi
        </label>
        <select
          value={data.alasanAktif}
          onChange={(e) => updateParam("alasan", e.target.value)}
          className="w-full h-9 px-2 text-xs rounded border border-line bg-card text-ink"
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
  );

  const downloadAction = (
    <a
      href={csvDownloadUrl}
      download
      className="inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-lg border border-line bg-card hover:bg-sunken text-xs font-semibold text-ink transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-10"
    >
      <Download size={15} aria-hidden />
      <span>Unduh CSV</span>
    </a>
  );

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-4">
      <div>
        <Link
          href="/bidan/obat"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-800 mb-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded"
        >
          <ArrowLeft size={14} aria-hidden />
          <span>Kembali ke Inventaris Obat</span>
        </Link>
      </div>

      <DataPanel
        title="Riwayat Pergerakan Stok Obat"
        description="Seluruh riwayat mutasi masuk, keluar, resep pasien, dan koreksi obat di PMB Ruswati"
        action={downloadAction}
        enableSearch
        searchPlaceholder="Cari nama obat..."
        searchValue={data.q || ""}
        enablePeriode
        currentDari={data.dari}
        currentSampai={data.sampai}
        defaultPreset="30-hari"
        extraDesktopToolbar={extraToolbar}
        extraMobileFilters={extraMobileFilters}
        activeChips={activeChips}
        onResetAll={handleResetAll}
        paginasi={data.paginasi}
        entityName="pergerakan stok"
      >
        {data.items.length === 0 ? (
          <div className="p-6">
            <EmptyState
              message="Tidak ada pergerakan stok pada periode ini."
              onReset={activeChips.length > 0 ? handleResetAll : undefined}
            />
          </div>
        ) : (
          <PergerakanTable items={data.items} />
        )}
      </DataPanel>
    </div>
  );
}
