"use client";

import type { UseFormRegister, FieldErrors } from "react-hook-form";
import { Activity } from "lucide-react";
import type { ImmunizationVisitInput, LastGrowthRecord } from "./types";
import { hitungUsia } from "@/lib/usia";

interface ImunisasiGrowthSectionProps {
  tanggalLahir: string;
  tanggalKunjungan: string;
  register: UseFormRegister<ImmunizationVisitInput>;
  errors: FieldErrors<ImmunizationVisitInput>;
  lastGrowth?: LastGrowthRecord | null;
}

function formatShortDate(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short" }).format(date);
}

function formatNumberId(val?: number | string | null): string {
  if (val === undefined || val === null || val === "") return "";
  return String(val).replace(".", ",");
}

export function ImunisasiGrowthSection({
  tanggalLahir,
  tanggalKunjungan,
  register,
  errors,
  lastGrowth,
}: ImunisasiGrowthSectionProps) {
  const usia = hitungUsia(tanggalLahir, tanggalKunjungan);
  const isBayi = usia.totalBulan < 24;
  const isUnder5Years = usia.tahun < 5;

  const dateLabel = lastGrowth ? formatShortDate(lastGrowth.tanggal) : "";

  return (
    <section className="bg-card border border-line rounded-xl p-5 space-y-4">
      <div className="flex items-center gap-2 border-b border-line pb-3">
        <div className="w-8 h-8 rounded-lg bg-teal-50 flex items-center justify-center text-teal-700">
          <Activity size={18} aria-hidden />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-ink">Pemantauan Tumbuh Kembang</h3>
          <p className="text-xs text-ink-2">
            Isi minimal berat badan jika kunjungan ini adalah penimbangan tanpa vaksinasi.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        {/* Berat Badan */}
        <div>
          <label
            htmlFor="beratBadanKg"
            className="block text-xs font-semibold text-ink mb-1.5"
          >
            Berat Badan (kg)
          </label>
          <input
            id="beratBadanKg"
            type="number"
            step="0.01"
            min="0.5"
            max="80"
            placeholder="mis. 5,2"
            {...register("beratBadanKg")}
            className="w-full px-3 py-2 text-sm bg-paper border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 tabular-nums min-h-[44px]"
          />
          {lastGrowth?.beratBadanKg && (
            <p className="text-xs text-ink-2 mt-1">
              Terakhir: {formatNumberId(lastGrowth.beratBadanKg)} kg, {dateLabel}
            </p>
          )}
          {errors.beratBadanKg?.message && (
            <p className="text-xs text-danger mt-1 font-medium">
              {errors.beratBadanKg.message}
            </p>
          )}
        </div>

        {/* Panjang / Tinggi Badan */}
        <div>
          <label
            htmlFor="tinggiBadanCm"
            className="block text-xs font-semibold text-ink mb-1.5"
          >
            {isBayi ? "Panjang Badan (cm)" : "Tinggi Badan (cm)"}
          </label>
          <input
            id="tinggiBadanCm"
            type="number"
            step="0.1"
            min="30"
            max="180"
            placeholder={isBayi ? "mis. 58,5" : "mis. 95,0"}
            {...register("tinggiBadanCm")}
            className="w-full px-3 py-2 text-sm bg-paper border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 tabular-nums min-h-[44px]"
          />
          {lastGrowth?.tinggiBadanCm && (
            <p className="text-xs text-ink-2 mt-1">
              Terakhir: {formatNumberId(lastGrowth.tinggiBadanCm)} cm, {dateLabel}
            </p>
          )}
          {errors.tinggiBadanCm?.message && (
            <p className="text-xs text-danger mt-1 font-medium">
              {errors.tinggiBadanCm.message}
            </p>
          )}
        </div>

        {/* Lingkar Kepala (hanya jika usia < 5 tahun) */}
        {isUnder5Years && (
          <div>
            <label
              htmlFor="lingkarKepalaCm"
              className="block text-xs font-semibold text-ink mb-1.5"
            >
              Lingkar Kepala (cm)
            </label>
            <input
              id="lingkarKepalaCm"
              type="number"
              step="0.1"
              min="25"
              max="65"
              placeholder="mis. 39,0"
              {...register("lingkarKepalaCm")}
              className="w-full px-3 py-2 text-sm bg-paper border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 tabular-nums min-h-[44px]"
            />
            {lastGrowth?.lingkarKepalaCm && (
              <p className="text-xs text-ink-2 mt-1">
                Terakhir: {formatNumberId(lastGrowth.lingkarKepalaCm)} cm, {dateLabel}
              </p>
            )}
            {errors.lingkarKepalaCm?.message && (
              <p className="text-xs text-danger mt-1 font-medium">
                {errors.lingkarKepalaCm.message}
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
