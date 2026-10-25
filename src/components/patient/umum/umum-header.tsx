import type { UseFormRegister, FieldErrors } from "react-hook-form";
import type { GeneralVisitInput } from "./types";
import { formatNomorRm } from "@/lib/nomor-rm";

interface PatientInfo {
  id: string;
  nama: string;
  rmSeq: number;
  tanggalLahir: string;
}

interface UmumHeaderProps {
  patient: PatientInfo;
  maxDate: string;
  register: UseFormRegister<GeneralVisitInput>;
  errors: FieldErrors<GeneralVisitInput>;
}

export function UmumHeader({
  patient,
  maxDate,
  register,
  errors,
}: UmumHeaderProps) {
  return (
    <section className="bg-card border border-line rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded tabular-nums">
              {formatNomorRm(patient.rmSeq)}
            </span>
            <h2 className="text-base font-semibold text-ink">{patient.nama}</h2>
          </div>
          <p className="text-xs text-ink-2 mt-0.5">Pemeriksaan Rawat Jalan Umum</p>
        </div>

        <div className="w-full sm:w-auto">
          <label
            htmlFor="tanggalKunjungan"
            className="block text-xs font-semibold text-ink mb-1"
          >
            Tanggal Kunjungan <span className="text-danger">*</span>
          </label>
          <input
            id="tanggalKunjungan"
            type="date"
            min={patient.tanggalLahir}
            max={maxDate}
            {...register("tanggalKunjungan")}
            className="w-full sm:w-44 px-3 py-2 text-base bg-paper border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 tabular-nums min-h-12"
          />
          {errors.tanggalKunjungan?.message && (
            <p className="text-xs text-danger mt-1 font-medium">
              {errors.tanggalKunjungan.message}
            </p>
          )}
        </div>
      </div>

      <div>
        <label htmlFor="keluhan" className="block text-xs font-semibold text-ink mb-1.5">
          Keluhan Utama / Alasan Kunjungan <span className="text-danger">*</span>
        </label>
        <textarea
          id="keluhan"
          rows={3}
          placeholder="Jelaskan keluhan yang dirasakan pasien, sejak kapan, dan gejala yang menyertai..."
          {...register("keluhan")}
          className="w-full px-3 py-2 text-sm bg-paper border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 resize-none min-h-19"
        />
        {errors.keluhan?.message && (
          <p className="text-xs text-danger mt-1 font-medium">{errors.keluhan.message}</p>
        )}
      </div>
    </section>
  );
}
