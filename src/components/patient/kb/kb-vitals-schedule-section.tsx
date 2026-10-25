"use client";

import type { UseFormRegister, FieldErrors } from "react-hook-form";
import { Activity, Calendar } from "lucide-react";
import type { KbVisitInput } from "./types";

interface KbVitalsScheduleSectionProps {
  isCabut?: boolean;
  tanggalKunjungan: string;
  register: UseFormRegister<KbVisitInput>;
  errors: FieldErrors<KbVisitInput>;
  isAutoSuggested: boolean;
  onTanggalKembaliChange: () => void;
}

export function KbVitalsScheduleSection({
  isCabut = false,
  tanggalKunjungan,
  register,
  errors,
  isAutoSuggested,
  onTanggalKembaliChange,
}: KbVitalsScheduleSectionProps) {
  return (
    <section className="bg-card border border-line rounded-xl p-5 space-y-5">
      {/* Tanda Vital & Fisik */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 border-b border-line pb-2.5">
          <div className="w-8 h-8 rounded-lg bg-teal-50 flex items-center justify-center text-teal-700">
            <Activity size={18} aria-hidden />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-ink">Pemeriksaan Fisik</h3>
            <p className="text-xs text-ink-2">
              Tekanan darah dan berat badan pasien saat kunjungan.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="sistolik"
              className="block text-xs font-semibold text-ink mb-1.5"
            >
              Sistolik (mmHg)
            </label>
            <input
              id="sistolik"
              type="number"
              min="60"
              max="260"
              placeholder="mis. 120"
              {...register("sistolik")}
              className="w-full px-3 py-2 text-base text-ink bg-paper border border-line rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 tabular-nums min-h-12"
            />
            {errors.sistolik?.message && (
              <p className="text-xs text-danger mt-1 font-medium">
                {errors.sistolik.message}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="diastolik"
              className="block text-xs font-semibold text-ink mb-1.5"
            >
              Diastolik (mmHg)
            </label>
            <input
              id="diastolik"
              type="number"
              min="30"
              max="160"
              placeholder="mis. 80"
              {...register("diastolik")}
              className="w-full px-3 py-2 text-base text-ink bg-paper border border-line rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 tabular-nums min-h-12"
            />
            {errors.diastolik?.message && (
              <p className="text-xs text-danger mt-1 font-medium">
                {errors.diastolik.message}
              </p>
            )}
          </div>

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
              step="0.1"
              min="20"
              max="200"
              placeholder="mis. 55"
              {...register("beratBadanKg")}
              className="w-full px-3 py-2 text-base text-ink bg-paper border border-line rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 tabular-nums min-h-12"
            />
            {errors.beratBadanKg?.message && (
              <p className="text-xs text-danger mt-1 font-medium">
                {errors.beratBadanKg.message}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Tanggal Kembali & Catatan */}
      <div className="space-y-4 pt-2 border-t border-line">
        <div className="flex items-center gap-2 border-b border-line pb-2.5">
          <div className="w-8 h-8 rounded-lg bg-teal-50 flex items-center justify-center text-teal-700">
            <Calendar size={18} aria-hidden />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-ink">
              {isCabut ? "Catatan & Keluhan" : "Jadwal Kunjungan Ulang & Catatan"}
            </h3>
            <p className="text-xs text-ink-2">
              {isCabut
                ? "Keluhan atau efek samping serta catatan bidan pasca pencabutan."
                : "Rencana jadwal kembali untuk suntik / kontrol serta keluhan atau efek samping."}
            </p>
          </div>
        </div>

        {!isCabut && (
          <div className="max-w-xs">
            <label
              htmlFor="tanggalKembali"
              className="block text-xs font-semibold text-ink mb-1.5"
            >
              Tanggal Kembali (Opsional)
            </label>
            <input
              id="tanggalKembali"
              type="date"
              min={tanggalKunjungan}
              {...register("tanggalKembali", {
                onChange: () => onTanggalKembaliChange(),
              })}
              className="w-full px-3 py-2 text-base bg-paper border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 tabular-nums min-h-12"
            />
            {isAutoSuggested && (
              <p className="text-[11px] text-teal-800 mt-1 font-medium">
                Disarankan otomatis, bisa diubah
              </p>
            )}
            {errors.tanggalKembali?.message && (
              <p className="text-xs text-danger mt-1 font-medium">
                {errors.tanggalKembali.message}
              </p>
            )}
          </div>
        )}

        <div>
          <label
            htmlFor="keluhan"
            className="block text-xs font-semibold text-ink mb-1.5"
          >
            Keluhan atau Efek Samping (Opsional)
          </label>
          <textarea
            id="keluhan"
            rows={2}
            placeholder="mis. Flek kecokelatan, pusing, kenaikan berat badan..."
            {...register("keluhan")}
            className="w-full px-3 py-2 text-sm bg-paper border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 resize-none min-h-16"
          />
        </div>

        <div>
          <label
            htmlFor="catatan"
            className="block text-xs font-semibold text-ink mb-1.5"
          >
            Catatan Bidan (Opsional)
          </label>
          <textarea
            id="catatan"
            rows={2}
            placeholder="mis. Edukasi waktu kembali sebelum obat habis, pola makan seimbang..."
            {...register("catatan")}
            className="w-full px-3 py-2 text-sm bg-paper border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 resize-none min-h-16"
          />
        </div>
      </div>
    </section>
  );
}
