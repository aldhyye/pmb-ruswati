"use client";

import type { UseFormRegister, FieldErrors } from "react-hook-form";
import type { ImmunizationVisitInput, PatientImunisasiProps } from "./types";
import { formatNomorRm } from "@/lib/nomor-rm";
import { hitungUsia, formatUsia } from "@/lib/usia";

interface ImunisasiHeaderProps {
  patient: PatientImunisasiProps;
  tanggalKunjungan: string;
  register: UseFormRegister<ImmunizationVisitInput>;
  errors: FieldErrors<ImmunizationVisitInput>;
  maxDate: string;
}

export function ImunisasiHeader({
  patient,
  tanggalKunjungan,
  register,
  errors,
  maxDate,
}: ImunisasiHeaderProps) {
  const usia = hitungUsia(patient.tanggalLahir, tanggalKunjungan || maxDate);
  const teksUsia = formatUsia(usia);

  return (
    <div className="bg-card border border-line rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded tabular-nums">
              {formatNomorRm(patient.rmSeq)}
            </span>
            <h2 className="text-base font-semibold text-ink">{patient.nama}</h2>
          </div>
          {patient.namaOrangTua && (
            <p className="text-xs text-ink-2 mt-0.5">
              Orang tua / Wali: <span className="font-medium text-ink">{patient.namaOrangTua}</span>
            </p>
          )}
        </div>

        <div className="text-xs text-ink-2">
          Usia saat kunjungan:{" "}
          <span className="font-semibold text-teal-800 tabular-nums">{teksUsia}</span>
        </div>
      </div>

      <div className="max-w-xs">
        <label
          htmlFor="tanggalKunjungan"
          className="block text-xs font-semibold text-ink mb-1.5"
        >
          Tanggal Kunjungan <span className="text-danger">*</span>
        </label>
        <input
          id="tanggalKunjungan"
          type="date"
          min={patient.tanggalLahir}
          max={maxDate}
          {...register("tanggalKunjungan")}
          className="w-full px-3 py-2 text-base bg-paper border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 tabular-nums min-h-12"
        />
        {errors.tanggalKunjungan?.message && (
          <p className="text-xs text-danger mt-1 font-medium">
            {errors.tanggalKunjungan.message}
          </p>
        )}
      </div>
    </div>
  );
}
