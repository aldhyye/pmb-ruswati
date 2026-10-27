"use client";

import React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { DateField } from "@/components/DateField";
import type { RingkasanMingguResult } from "@/lib/queries/jadwal-minggu";
import { getTodayJakartaYmd } from "@/lib/pregnancy";

interface StripMingguJadwalProps {
  ringkasanMinggu: RingkasanMingguResult;
  selectedTanggal: string;
}

export function StripMingguJadwal({
  ringkasanMinggu,
  selectedTanggal,
}: StripMingguJadwalProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const todayYmd = getTodayJakartaYmd();

  const navigateDate = (newDateYmd: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tanggal", newDateYmd);
    params.delete("page"); // reset pagination
    router.push(`/bidan/jadwal?${params.toString()}`);
  };

  const handlePrevWeek = () => navigateDate(ringkasanMinggu.prevMingguYmd);
  const handleNextWeek = () => navigateDate(ringkasanMinggu.nextMingguYmd);
  const handleToday = () => navigateDate(todayYmd);

  const isToday = selectedTanggal === todayYmd;

  return (
    <div className="bg-card border border-line rounded-2xl p-3.5 sm:p-5 space-y-3.5">
      {/* Baris Kontrol Atas: Navigasi Minggu & Pemilih Lompat Tanggal */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Kontrol Minggu Sebelumnya/Berikutnya & Rentang */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={handlePrevWeek}
            aria-label="Minggu sebelumnya"
            className="p-2 text-ink-2 hover:text-ink hover:bg-sunken rounded-xl min-h-11 min-w-11 flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 cursor-pointer"
          >
            <ChevronLeft size={18} aria-hidden />
          </button>

          <span className="text-xs sm:text-sm font-bold text-ink px-1 whitespace-nowrap">
            {ringkasanMinggu.labelRentangMinggu}
          </span>

          <button
            type="button"
            onClick={handleNextWeek}
            aria-label="Minggu berikutnya"
            className="p-2 text-ink-2 hover:text-ink hover:bg-sunken rounded-xl min-h-11 min-w-11 flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 cursor-pointer"
          >
            <ChevronRight size={18} aria-hidden />
          </button>

          {!isToday && (
            <button
              type="button"
              onClick={handleToday}
              className="ml-1 sm:ml-2 px-3 py-1 text-xs font-semibold text-teal-700 bg-teal-50 hover:bg-teal-100 rounded-lg border border-teal-200 transition-colors min-h-11 flex items-center justify-center cursor-pointer"
            >
              Hari Ini
            </button>
          )}
        </div>

        {/* Input Lompat Tanggal Cepat */}
        <div className="flex items-center gap-2">
          <div className="w-full sm:w-auto">
            <DateField
              value={selectedTanggal}
              onChange={(e) => {
                if (e.target.value) navigateDate(e.target.value);
              }}
              aria-label="Lompat ke tanggal spesifik"
              className="text-xs min-h-11"
            />
          </div>
        </div>
      </div>

      {/* Strip 7 Hari (Senin - Minggu): Geser horizontal di HP */}
      <div className="flex items-stretch gap-2 overflow-x-auto pb-1 pt-0.5 no-scrollbar sm:grid sm:grid-cols-7">
        {ringkasanMinggu.hariItems.map((day) => {
          const isSelected = day.isTerpilih;

          return (
            <button
              key={day.tanggal}
              type="button"
              onClick={() => navigateDate(day.tanggal)}
              aria-current={isSelected ? "date" : undefined}
              className={`shrink-0 w-22 sm:w-auto p-2.5 rounded-xl border text-center transition-all flex flex-col items-center justify-between min-h-24 sm:min-h-26 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 ${
                isSelected
                  ? "bg-teal-700 text-white border-teal-800 shadow-sm"
                  : day.isTutup || day.isLiburMingguan
                  ? "bg-sunken/60 border-line/60 text-ink-2 hover:bg-sunken"
                  : "bg-paper border-line text-ink hover:border-teal-300 hover:bg-teal-50/30"
              }`}
            >
              {/* Header Hari */}
              <div className="w-full flex items-center justify-between">
                <span
                  className={`text-[11px] font-semibold uppercase tracking-wider ${
                    isSelected ? "text-teal-100" : "text-ink-2"
                  }`}
                >
                  {day.namaHari}
                </span>

                {day.isHariIni && (
                  <span
                    className={`text-[9px] font-bold px-1.5 py-0.2 rounded-full ${
                      isSelected
                        ? "bg-white text-teal-800"
                        : "bg-teal-100 text-teal-800"
                    }`}
                  >
                    Hari Ini
                  </span>
                )}
              </div>

              {/* Tanggal Besar */}
              <div className="my-1">
                <span
                  className={`text-xl font-bold tabular-nums ${
                    isSelected ? "text-white" : "text-ink"
                  }`}
                >
                  {day.tanggalNo}
                </span>
                <span
                  className={`text-[10px] ml-0.5 ${
                    isSelected ? "text-teal-100" : "text-ink-2"
                  }`}
                >
                  {day.bulanSingkat}
                </span>
              </div>

              {/* Badge Status / Kuota */}
              <div className="w-full">
                {day.isTutup ? (
                  <span
                    className={`block text-[10px] font-semibold py-0.5 px-1 rounded ${
                      isSelected
                        ? "bg-teal-800 text-amber-200"
                        : "bg-danger/10 text-danger"
                    }`}
                  >
                    Tutup
                  </span>
                ) : day.isLiburMingguan ? (
                  <span
                    className={`block text-[10px] font-semibold py-0.5 px-1 rounded ${
                      isSelected
                        ? "bg-teal-800 text-teal-100"
                        : "bg-line/70 text-ink-2"
                    }`}
                  >
                    Libur
                  </span>
                ) : (
                  <div className="flex items-center justify-center gap-1">
                    <span
                      className={`text-[11px] font-semibold tabular-nums px-1.5 py-0.5 rounded ${
                        isSelected
                          ? "bg-teal-800 text-teal-100"
                          : day.terisi >= day.kuotaHarian
                          ? "bg-warning/20 text-warning"
                          : "bg-sunken text-ink"
                      }`}
                    >
                      {day.terisi}/{day.kuotaHarian}
                    </span>
                    {day.menunggu > 0 && (
                      <span
                        title={`${day.menunggu} janji menunggu`}
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          isSelected ? "bg-amber-300" : "bg-warning"
                        }`}
                      />
                    )}
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
