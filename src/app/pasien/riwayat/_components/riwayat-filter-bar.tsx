"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { FilterJenisPopover, type JenisOption } from "@/components/list/filter-jenis-popover";
import { FilterPeriodePopover } from "@/components/list/filter-periode-popover";

interface RiwayatFilterBarProps {
  currentJenis: string;
  currentDari?: string;
  currentSampai?: string;
}

const JENIS_OPTIONS: JenisOption[] = [
  { id: "SEMUA", label: "Semua Jenis" },
  { id: "ANC", label: "Kehamilan (ANC)" },
  { id: "IMUNISASI", label: "Imunisasi" },
  { id: "KB", label: "KB" },
  { id: "UMUM", label: "Pemeriksaan Umum" },
];

export function RiwayatFilterBar({
  currentJenis,
  currentDari,
  currentSampai,
}: RiwayatFilterBarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleSelectJenis = (jenisId: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (jenisId === "SEMUA") {
      params.delete("jenis");
    } else {
      params.set("jenis", jenisId);
    }
    params.delete("hal");
    const query = params.toString();
    router.push(query ? `/pasien/riwayat?${query}` : "/pasien/riwayat");
  };

  const handleApplyPeriode = (dari?: string, sampai?: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (dari) params.set("dari", dari);
    else params.delete("dari");

    if (sampai) params.set("sampai", sampai);
    else params.delete("sampai");

    params.delete("hal");
    const query = params.toString();
    router.push(query ? `/pasien/riwayat?${query}` : "/pasien/riwayat");
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <FilterJenisPopover
        options={JENIS_OPTIONS}
        currentJenis={currentJenis}
        onSelect={handleSelectJenis}
      />

      <FilterPeriodePopover
        currentDari={currentDari}
        currentSampai={currentSampai}
        defaultPreset="semua"
        onApply={handleApplyPeriode}
      />
    </div>
  );
}
