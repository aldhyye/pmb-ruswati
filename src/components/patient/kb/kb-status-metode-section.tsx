"use client";

import { useState } from "react";
import type { UseFormRegister, FieldErrors, UseFormSetValue } from "react-hook-form";
import { ShieldCheck, AlertCircle } from "lucide-react";
import { formatNomorRm } from "@/lib/nomor-rm";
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
  const [metodeNotice, setMetodeNotice] = useState<string | null>(null);

  const handleStatusClick = (val: StatusAkseptorCode) => {
    setValue("statusAkseptor", val, { shouldValidate: true });
    if (val === "CABUT") {
      setValue("tanggalKembali", "");
      if (selectedMetode !== "IUD" && selectedMetode !== "Implan") {
        setValue("metode", "", { shouldValidate: true });
        setMetodeNotice("Pilihan metode dikosongkan. Hanya IUD dan implan yang bisa dicabut.");
        onMethodOrStatusChange("", val);
        return;
      }
    } else {
      setMetodeNotice(null);
    }
    onMethodOrStatusChange(selectedMetode, val);
  };

  const handleMetodeClick = (val: string) => {
    setMetodeNotice(null);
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
              {formatNomorRm(patient.rmSeq)}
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
            className="w-full sm:w-44 px-3 py-2 text-base bg-paper border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 tabular-nums min-h-12"
          />
          {errors.tanggalKunjungan?.message && (
            <p className="text-xs text-danger mt-1 font-medium">
              {errors.tanggalKunjungan.message}
            </p>
          )}
        </div>
      </div>

      {/* Skrining Kehamilan & HPHT Terakhir */}
      <div className="bg-sunken/40 border border-line rounded-xl p-4 space-y-4">
        <div>
          <label
            htmlFor="hphtTerakhir"
            className="block text-xs font-semibold text-ink mb-1.5"
          >
            HPHT Terakhir (Opsional)
          </label>
          <input
            id="hphtTerakhir"
            type="date"
            max={maxDate}
            {...register("hphtTerakhir")}
            className="w-full sm:w-48 px-3 py-2 text-base bg-paper border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 tabular-nums min-h-12"
          />
          <p className="text-[11px] text-ink-2 mt-1">
            Hari pertama haid terakhir. Tidak boleh setelah tanggal kunjungan.
          </p>
          {errors.hphtTerakhir?.message && (
            <p className="text-xs text-danger mt-1 font-medium">
              {errors.hphtTerakhir.message}
            </p>
          )}
        </div>

        <div className="pt-1">
          <label className="flex items-start gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              id="dipastikanTidakHamil"
              {...register("dipastikanTidakHamil")}
              className="mt-0.5 h-4 w-4 rounded border-line text-teal-700 focus-visible:ring-2 focus-visible:ring-teal-700"
            />
            <div>
              <span className="text-xs font-semibold text-ink">
                Telah dipastikan tidak hamil {!isCabut && <span className="text-danger">*</span>}
              </span>
              <p className="text-xs text-ink-2 mt-0.5">
                {isCabut
                  ? "Opsional untuk tindakan cabut/pelepasan kontrasepsi."
                  : "Wajib dipastikan sebelum memberikan atau melanjutkan layanan KB."}
              </p>
            </div>
          </label>
          {errors.dipastikanTidakHamil?.message && (
            <p className="text-xs text-danger mt-1.5 font-medium">
              {errors.dipastikanTidakHamil.message}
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
                className={`py-2 px-3 text-xs rounded-lg transition-colors min-h-10 font-medium flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 ${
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
            const isCabutAllowed = m.value === "IUD" || m.value === "Implan";
            const isDisabled = isCabut && !isCabutAllowed;
            return (
              <button
                key={m.value}
                type="button"
                disabled={isDisabled}
                title={isDisabled ? "Hanya IUD dan implan yang bisa dicabut." : undefined}
                onClick={() => !isDisabled && handleMetodeClick(m.value)}
                className={`px-3.5 py-2 text-xs rounded-lg border transition-colors min-h-10 flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 ${
                  isDisabled
                    ? "opacity-40 cursor-not-allowed bg-sunken border-line text-ink-2"
                    : active
                    ? "bg-teal-50 border-teal-700 text-teal-800 font-semibold"
                    : "bg-paper border-line text-ink hover:border-line-strong hover:bg-card"
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>
        {metodeNotice && (
          <div
            role="status"
            className="p-2.5 bg-warning/10 border border-warning/40 rounded-lg text-xs text-warning flex items-center gap-1.5"
          >
            <AlertCircle size={14} aria-hidden />
            <span>{metodeNotice}</span>
          </div>
        )}
        {isCabut && !metodeNotice && (
          <p className="text-xs text-ink-2">
            Hanya IUD dan implan yang bisa dicabut.
          </p>
        )}
        {errors.metode?.message && (
          <p className="text-xs text-danger font-medium">{errors.metode.message}</p>
        )}
      </div>
    </section>
  );
}
