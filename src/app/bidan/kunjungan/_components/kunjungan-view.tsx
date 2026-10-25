"use client";

import React from "react";
import { useRouter } from "next/navigation";
import type { RegisterKunjunganResult } from "@/lib/queries/kunjungan";
import { KunjunganTableDesktop } from "./kunjungan-table-desktop";
import { KunjunganListMobile } from "./kunjungan-list-mobile";
import { FilterUsiaPopover } from "./filter-usia-popover";
import { FilterUsiaMobile } from "./filter-usia-mobile";
import { DAFTAR_KATEGORI_UMUR } from "@/lib/kategori-umur";
import { DataPanel } from "@/components/list/data-panel";
import { EmptyState } from "@/components/list/EmptyState";
import { getTodayJakartaYmd } from "@/lib/periode";
import { formatLabelPeriode } from "@/lib/periode-label";
import type { ActiveChipItem } from "@/components/list/active-filter-chips";
import type { JenisOption } from "@/components/list/filter-jenis-popover";
import { BackLink } from "@/components/navigation/back-link";

interface KunjunganViewProps {
  data: RegisterKunjunganResult;
}

export function KunjunganView({ data }: KunjunganViewProps) {
  const router = useRouter();
  const today = getTodayJakartaYmd();

  const isDateFiltered = data.dari !== today || data.sampai !== today;
  const isJenisFiltered = data.jenisAktif !== "SEMUA";
  const isSearchFiltered = Boolean(data.q);
  const isUsiaFiltered = Boolean(data.usiaAktif);

  const jenisOptions: JenisOption[] = [
    { id: "SEMUA", label: "Semua Jenis", count: data.summary.total },
    { id: "ANC", label: "ANC", count: data.summary.anc },
    { id: "IMUNISASI", label: "Imunisasi", count: data.summary.imunisasi },
    { id: "KB", label: "KB", count: data.summary.kb },
    { id: "UMUM", label: "Umum", count: data.summary.umum },
  ];

  // Susun chip filter aktif
  const activeChips: ActiveChipItem[] = [];

  if (isSearchFiltered && data.q) {
    activeChips.push({
      key: "search",
      label: `Cari: "${data.q}"`,
      onRemove: () => {
        const params = new URLSearchParams(window.location.search);
        params.delete("q");
        params.delete("hal");
        router.push(`/bidan/kunjungan?${params.toString()}`);
      },
    });
  }

  if (isJenisFiltered) {
    activeChips.push({
      key: "jenis",
      label: `Jenis: ${data.jenisAktif}`,
      onRemove: () => {
        const params = new URLSearchParams(window.location.search);
        params.delete("jenis");
        params.delete("hal");
        router.push(`/bidan/kunjungan?${params.toString()}`);
      },
    });
  }

  if (isUsiaFiltered && data.usiaAktif) {
    const opt = DAFTAR_KATEGORI_UMUR.find((k) => k.id === data.usiaAktif);
    const label = opt ? opt.label : data.usiaAktif;
    activeChips.push({
      key: "usia",
      label: `Usia: ${label}`,
      onRemove: () => {
        const params = new URLSearchParams(window.location.search);
        params.delete("usia");
        params.delete("hal");
        router.push(`/bidan/kunjungan?${params.toString()}`);
      },
    });
  }

  if (isDateFiltered) {
    activeChips.push({
      key: "periode",
      label: `Periode: ${formatLabelPeriode(data.dari, data.sampai, "hari-ini")}`,
      onRemove: () => {
        const params = new URLSearchParams(window.location.search);
        params.delete("dari");
        params.delete("sampai");
        params.delete("hal");
        router.push(`/bidan/kunjungan?${params.toString()}`);
      },
    });
  }

  const handleSelectUsia = (val: string) => {
    const params = new URLSearchParams(window.location.search);
    if (!val || val === "semua") {
      params.delete("usia");
    } else {
      params.set("usia", val);
    }
    params.delete("hal");
    router.push(`/bidan/kunjungan?${params.toString()}`);
  };

  const handleResetAll = () => {
    const params = new URLSearchParams(window.location.search);
    const kembali = params.get("kembali");
    router.push(
      kembali
        ? `/bidan/kunjungan?kembali=${encodeURIComponent(kembali)}`
        : "/bidan/kunjungan",
    );
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-4">
      <BackLink requireKembali />
      <DataPanel
        title="Register Kunjungan"
        description="Daftar seluruh pelayanan rekam medis pasien di PMB Ruswati"
        enableSearch
        searchPlaceholder="Cari nama pasien atau no. RM..."
        searchValue={data.q || ""}
        jenisOptions={jenisOptions}
        currentJenis={data.jenisAktif}
        enablePeriode
        currentDari={data.dari}
        currentSampai={data.sampai}
        defaultPreset="hari-ini"
        extraDesktopToolbar={
          <FilterUsiaPopover
            currentUsia={data.usiaAktif}
            onSelect={handleSelectUsia}
          />
        }
        extraMobileFilters={
          <FilterUsiaMobile
            currentUsia={data.usiaAktif}
            onSelect={handleSelectUsia}
          />
        }
        activeChips={activeChips}
        onResetAll={handleResetAll}
        paginasi={data.paginasi}
        entityName="kunjungan"
      >
        {data.items.length === 0 ? (
          <div className="p-6">
            <EmptyState
              message="Tidak ada kunjungan pada periode ini."
              onReset={activeChips.length > 0 ? handleResetAll : undefined}
            />
          </div>
        ) : (
          <div>
            <KunjunganTableDesktop items={data.items} />
            <KunjunganListMobile items={data.items} />
          </div>
        )}
      </DataPanel>
    </div>
  );
}
