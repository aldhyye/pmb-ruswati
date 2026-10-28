"use client";

import React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  parsePureUtcDate,
  formatUtcToYmd,
  getTodayJakartaYmd,
} from "@/lib/pregnancy";
import { formatTanggalLengkapWib } from "@/lib/waktu-wib";
import { DateField } from "@/components/DateField";

interface NavigasiTanggalJadwalProps {
  tanggal: string;
}

export function NavigasiTanggalJadwal({ tanggal }: NavigasiTanggalJadwalProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const todayYmd = getTodayJakartaYmd();

  const dCurrent = parsePureUtcDate(tanggal);
  const isToday = tanggal === todayYmd;
  const tanggalLabel = formatTanggalLengkapWib(dCurrent);

  const navigateDate = (newDateStr: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tanggal", newDateStr);
    params.delete("page"); // reset pagination
    router.push(`/bidan/jadwal?${params.toString()}`);
  };

  const handlePrevDay = () => {
    const prev = new Date(dCurrent.getTime() - 24 * 60 * 60 * 1000);
    navigateDate(formatUtcToYmd(prev));
  };

  const handleNextDay = () => {
    const next = new Date(dCurrent.getTime() + 24 * 60 * 60 * 1000);
    navigateDate(formatUtcToYmd(next));
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.value) {
      navigateDate(e.target.value);
    }
  };

  return (
    <div className="bg-card border border-line rounded-xl px-3 py-2 sm:px-4 sm:py-2 flex flex-wrap items-center justify-between gap-2.5 min-h-12">
      {/* Kelompok Navigasi Hari: [‹]  Rabu, 28 Oktober 2026  [Hari ini]  [›] */}
      <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
        <button
          type="button"
          onClick={handlePrevDay}
          aria-label="Hari sebelumnya"
          className="p-1.5 text-ink-2 hover:text-ink hover:bg-sunken rounded-lg min-h-10 min-w-10 flex items-center justify-center transition-colors border border-line/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 cursor-pointer"
        >
          <ChevronLeft size={18} aria-hidden />
        </button>

        <span className="text-xs sm:text-sm font-semibold text-ink px-1 whitespace-nowrap">
          {tanggalLabel}
        </span>

        {!isToday && (
          <button
            type="button"
            onClick={() => navigateDate(todayYmd)}
            className="px-2.5 py-1 text-xs font-semibold text-teal-700 bg-teal-50 hover:bg-teal-100 rounded-lg border border-teal-200 transition-colors min-h-10 flex items-center justify-center cursor-pointer"
          >
            Hari Ini
          </button>
        )}

        <button
          type="button"
          onClick={handleNextDay}
          aria-label="Hari berikutnya"
          className="p-1.5 text-ink-2 hover:text-ink hover:bg-sunken rounded-lg min-h-10 min-w-10 flex items-center justify-center transition-colors border border-line/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 cursor-pointer"
        >
          <ChevronRight size={18} aria-hidden />
        </button>
      </div>

      {/* Pemilih Tanggal Bersama (DateField) untuk Lompat */}
      <div className="flex items-center gap-2 w-full sm:w-auto">
        <DateField
          value={tanggal}
          onChange={handleInputChange}
          aria-label="Lompat ke tanggal spesifik"
          className="text-xs min-h-10 w-full sm:w-auto"
        />
      </div>
    </div>
  );
}
