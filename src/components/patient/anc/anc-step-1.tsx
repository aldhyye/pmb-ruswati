import React from "react";
import Link from "next/link";
import type { UseFormRegister, FieldErrors } from "react-hook-form";
import type { AncVisitInput } from "@/lib/validation/anc";
import { FormField } from "@/components/ui/FormField";
import { DateField } from "@/components/DateField";
import { Button } from "@/components/ui/Button";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { AncAutoResultsCard, type DebouncedResults } from "./anc-auto-results-card";

interface AncStep1Props {
  register: UseFormRegister<AncVisitInput>;
  errors: FieldErrors<AncVisitInput>;
  patientId: string;
  lastHpht?: string | null;
  debouncedResults: DebouncedResults;
  onNext: () => void;
}

export function AncStep1({
  register,
  errors,
  patientId,
  lastHpht,
  debouncedResults,
  onNext,
}: AncStep1Props) {
  return (
    <div className="bg-card border border-line rounded-lg p-5 sm:p-6 space-y-5">
      {/* Tanggal Kunjungan */}
      <DateField
        id="anc-tanggalKunjungan"
        label="Tanggal Kunjungan"
        error={errors.tanggalKunjungan?.message}
        {...register("tanggalKunjungan")}
      />

      {/* HPHT tepat di bawah tanggal kunjungan */}
      <div>
        <DateField
          id="anc-hpht"
          label="Hari Pertama Haid Terakhir (HPHT)"
          error={errors.hpht?.message}
          {...register("hpht")}
        />
        {lastHpht && (
          <p className="text-xs text-ink-2 mt-1">
            HPHT terisi otomatis dari pemeriksaan sebelumnya dan dapat Anda ubah bila perlu.
          </p>
        )}
      </div>

      {/* Tekanan Darah: Sistolik & Diastolik */}
      <div className="grid grid-cols-2 gap-4">
        <FormField
          id="anc-sistolik"
          label="Sistolik (mmHg)"
          type="number"
          placeholder="mis. 120"
          error={errors.sistolik?.message}
          {...register("sistolik")}
        />
        <FormField
          id="anc-diastolik"
          label="Diastolik (mmHg)"
          type="number"
          placeholder="mis. 80"
          error={errors.diastolik?.message}
          {...register("diastolik")}
        />
      </div>

      {/* Pengukuran Antropometri: Berat Badan, Tinggi Badan, LILA */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <FormField
          id="anc-beratBadanKg"
          label="Berat Badan (kg)"
          type="number"
          step="0.1"
          placeholder="Contoh: 56.5"
          error={errors.beratBadanKg?.message}
          {...register("beratBadanKg")}
        />
        <FormField
          id="anc-tinggiBadanCm"
          label="Tinggi Badan (cm)"
          type="number"
          step="0.1"
          placeholder="Contoh: 158"
          error={errors.tinggiBadanCm?.message}
          {...register("tinggiBadanCm")}
        />
        <FormField
          id="anc-lilaCm"
          label="LILA (cm, opsional)"
          type="number"
          step="0.1"
          placeholder="Contoh: 24.5"
          error={errors.lilaCm?.message}
          {...register("lilaCm")}
        />
      </div>

      {/* Keluhan */}
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="anc-keluhan"
          className="text-sm font-medium text-ink leading-tight"
        >
          Keluhan Pasien (Opsional)
        </label>
        <textarea
          id="anc-keluhan"
          rows={3}
          placeholder="Contoh: Mual ringan di pagi hari, pusing"
          className="w-full px-3 py-2 text-sm text-ink bg-white border border-line rounded-sm placeholder:text-line-strong focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700 focus-visible:ring-offset-2 transition-colors"
          {...register("keluhan")}
        />
      </div>

      {/* SATU Kartu Hasil Otomatis di akhir Langkah 1 */}
      <AncAutoResultsCard debouncedResults={debouncedResults} />

      {/* Tombol Aksi Langkah 1: menempel di bawah layar pada HP */}
      <div className="sticky bottom-0 bg-card border-t border-line -mx-5 -mb-5 sm:static sm:mx-0 sm:mb-0 sm:border-0 p-4 sm:p-0 sm:pt-4 sm:border-t sm:border-line pb-[calc(1rem+env(safe-area-inset-bottom))] sm:pb-0 flex items-center justify-between z-10">
        <Link
          href={`/bidan/pasien/${patientId}/kunjungan/baru`}
          className="inline-flex items-center justify-center min-h-12 px-4 py-2.5 text-xs font-semibold text-ink-2 hover:text-ink hover:bg-sunken rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
        >
          <ArrowLeft size={16} className="mr-1.5" aria-hidden />
          <span>Kembali</span>
        </Link>

        <Button
          type="button"
          variant="primary"
          onClick={onNext}
          className="min-h-12 w-auto"
        >
          <span>Lanjut: Kehamilan</span>
          <ArrowRight size={16} aria-hidden />
        </Button>
      </div>
    </div>
  );
}
