"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  parsePureUtcDate,
  formatUtcToYmd,
  getTodayJakartaYmd,
} from "@/lib/pregnancy";
import { formatTanggalLengkapWib } from "@/lib/waktu-wib";

interface PenyeleksiTanggalProps {
  tanggal: string;
}

export function PenyeleksiTanggal({ tanggal }: PenyeleksiTanggalProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const todayYmd = getTodayJakartaYmd();

  const dCurrent = parsePureUtcDate(tanggal);
  const isToday = tanggal === todayYmd;
  const tanggalLabel = formatTanggalLengkapWib(dCurrent);

  const navigateDate = (newDateStr: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tanggal", newDateStr);
    params.delete("page"); // reset pagination saat ganti tanggal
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
    <div className="flex flex-wrap items-center justify-between gap-3 bg-card border border-line rounded-xl p-3.5 sm:p-4">
      {/* Tombol navigasi hari */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={handlePrevDay}
          aria-label="Hari sebelumnya"
          className="p-2 text-ink-2 hover:text-ink hover:bg-sunken rounded-lg min-h-12 min-w-12 flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
        >
          <ChevronLeft size={20} aria-hidden />
        </button>

        <div className="text-center px-1">
          <p className="text-xs sm:text-sm font-semibold text-ink leading-tight">
            {tanggalLabel}
          </p>
          <p className="text-[11px] text-ink-2 tabular-nums mt-0.5">
            {tanggal} {isToday && <span className="font-semibold text-teal-700">(Hari Ini)</span>}
          </p>
        </div>

        <button
          type="button"
          onClick={handleNextDay}
          aria-label="Hari berikutnya"
          className="p-2 text-ink-2 hover:text-ink hover:bg-sunken rounded-lg min-h-12 min-w-12 flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
        >
          <ChevronRight size={20} aria-hidden />
        </button>
      </div>

      {/* Input pemilih tanggal & tombol Hari Ini */}
      <div className="flex items-center gap-2">
        {!isToday && (
          <button
            type="button"
            onClick={() => navigateDate(todayYmd)}
            className="px-3 py-1.5 text-xs font-semibold text-teal-700 bg-teal-50 hover:bg-teal-100 rounded-lg border border-teal-200 transition-colors min-h-12 flex items-center justify-center"
          >
            Hari Ini
          </button>
        )}

        <div className="relative">
          <input
            type="date"
            value={tanggal}
            onChange={handleInputChange}
            aria-label="Pilih tanggal jadwal"
            className="px-3 py-1.5 text-xs bg-paper border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 tabular-nums min-h-12"
          />
        </div>
      </div>
    </div>
  );
}
