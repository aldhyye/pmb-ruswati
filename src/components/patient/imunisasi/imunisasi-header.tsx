"use client";

import type { UseFormRegister, FieldErrors } from "react-hook-form";
import type { ImmunizationVisitInput, PatientImunisasiProps } from "./types";
import { formatNomorRm } from "@/lib/nomor-rm";
import { hitungUsia, formatUsia } from "@/lib/usia";
import { DateField } from "@/components/DateField";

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
            <span className="text-xs font-semibold text-teal-700 bg-teal-50 px-2 py-0.5 rounded tabular-nums">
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
        <DateField
          id="tanggalKunjungan"
          label="Tanggal Kunjungan"
          required
          min={patient.tanggalLahir}
          max={maxDate}
          error={errors.tanggalKunjungan?.message}
          {...register("tanggalKunjungan")}
        />
      </div>
    </div>
  );
}
