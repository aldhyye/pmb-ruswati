"use client";

import type { UseFormRegister, FieldErrors, UseFormSetValue } from "react-hook-form";
import { ShieldCheck } from "lucide-react";
import { formatRm } from "@/lib/format";
import {
  DAFTAR_METODE_KB,
  STATUS_AKSEPTOR_OPTIONS,
  type StatusAkseptorCode,
} from "@/lib/kb";
import type { KbVisitInput, PatientKbProps } from "./types";

interface KbStatusMetodeSectionProps {
  patient: PatientKbProps;
  register: UseFormRegister<KbVisitInput>;
  setValue: UseFormSetValue<KbVisitInput>;
  errors: FieldErrors<KbVisitInput>;
  maxDate: string;
  selectedStatus?: StatusAkseptorCode;
  selectedMetode?: string;
  onMethodOrStatusChange: (metode: string, status: StatusAkseptorCode) => void;
}

export function KbStatusMetodeSection({
  patient,
  register,
  setValue,
  errors,
  maxDate,
  selectedStatus = "ULANG",
  selectedMetode = "Suntik 3 bulan",
  onMethodOrStatusChange,
}: KbStatusMetodeSectionProps) {
  const isCabut = selectedStatus === "CABUT";
  const isLainnya = selectedMetode === "Lainnya";

  const handleStatusClick = (val: StatusAkseptorCode) => {
    setValue("statusAkseptor", val, { shouldValidate: true });
    onMethodOrStatusChange(selectedMetode, val);
  };

  const handleMetodeClick = (val: string) => {
    setValue("metode", val, { shouldValidate: true });
    onMethodOrStatusChange(val, selectedStatus);
  };

  return (
    <section className="bg-card border border-line rounded-xl p-5 space-y-5">
      {/* Identitas Pasien & Tanggal Kunjungan */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded tabular-nums">
              {formatRm(patient.rmSeq)}
            </span>
            <h2 className="text-base font-semibold text-ink">{patient.nama}</h2>
          </div>
          <p className="text-xs text-ink-2 mt-0.5">
            Pelayanan Keluarga Berencana (KB)
          </p>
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
            className="w-full sm:w-44 px-3 py-2 text-sm bg-paper border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 tabular-nums min-h-[44px]"
          />
          {errors.tanggalKunjungan?.message && (
            <p className="text-xs text-danger mt-1 font-medium">
              {errors.tanggalKunjungan.message}
            </p>
          )}
        </div>
      </div>

      {/* SegmentedControl Status Akseptor */}
      <div className="space-y-2">
        <label className="block text-xs font-semibold text-ink">
          Status Akseptor <span className="text-danger">*</span>
        </label>
        <div className="bg-sunken p-1 rounded-xl border border-line grid grid-cols-2 sm:grid-cols-4 gap-1">
          {STATUS_AKSEPTOR_OPTIONS.map((opt) => {
            const active = selectedStatus === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => handleStatusClick(opt.value)}
                className={`py-2 px-3 text-xs rounded-lg transition-colors min-h-[40px] font-medium flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 ${
                  active
                    ? "bg-card text-teal-800 font-semibold border border-line shadow-none"
                    : "text-ink-2 hover:text-ink hover:bg-card/50"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
        {isCabut && (
          <p className="text-xs text-teal-800 bg-teal-50 border border-teal-200 px-3 py-1.5 rounded-lg">
            Untuk akseptor <strong>Cabut</strong>, pilih metode di bawah sebagai metode yang dicabut.
          </p>
        )}
      </div>

      {/* Pilihan Chip Metode Kontrasepsi */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <ShieldCheck size={16} className="text-teal-700" aria-hidden />
          <label className="text-xs font-semibold text-ink">
            {isCabut ? "Metode yang Dicabut" : "Metode Kontrasepsi"}{" "}
            <span className="text-danger">*</span>
          </label>
        </div>

        <div className="flex flex-wrap gap-2">
          {DAFTAR_METODE_KB.map((m) => {
            const active = selectedMetode === m.value;
            return (
              <button
                key={m.value}
                type="button"
                onClick={() => handleMetodeClick(m.value)}
                className={`px-3.5 py-2 text-xs rounded-lg border transition-colors min-h-[40px] flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 ${
                  active
                    ? "bg-teal-50 border-teal-700 text-teal-800 font-semibold"
                    : "bg-paper border-line text-ink hover:border-line-strong hover:bg-card"
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>
        {errors.metode?.message && (
          <p className="text-xs text-danger font-medium">{errors.metode.message}</p>
        )}

        {/* Input Teks Bebas jika memilih 'Lainnya' */}
        {isLainnya && (
          <div className="pt-2">
            <label
              htmlFor="metodeLainnya"
              className="block text-xs font-semibold text-ink mb-1"
            >
              Nama Metode Kontrasepsi Lainnya <span className="text-danger">*</span>
            </label>
            <input
              id="metodeLainnya"
              type="text"
              placeholder="Ketik metode kontrasepsi lainnya..."
              {...register("metodeLainnya")}
              className="w-full max-w-md px-3 py-2 text-sm bg-paper border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-[44px]"
            />
            {errors.metodeLainnya?.message && (
              <p className="text-xs text-danger mt-1 font-medium">
                {errors.metodeLainnya.message}
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
