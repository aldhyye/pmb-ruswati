"use client";

import type { UseFormRegister, FieldErrors } from "react-hook-form";
import { Activity } from "lucide-react";
import type { GeneralVisitInput } from "./types";

interface UmumVitalsSectionProps {
  register: UseFormRegister<GeneralVisitInput>;
  errors: FieldErrors<GeneralVisitInput>;
}

export function UmumVitalsSection({ register, errors }: UmumVitalsSectionProps) {
  return (
    <section className="bg-card border border-line rounded-xl p-5 space-y-4">
      <div className="flex items-center gap-2 border-b border-line pb-3">
        <div className="w-8 h-8 rounded-lg bg-teal-50 flex items-center justify-center text-teal-700">
          <Activity size={18} aria-hidden />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-ink">Tanda-Tanda Vital & Fisik</h3>
          <p className="text-xs text-ink-2">
            Pemeriksaan tanda vital bersifat opsional sesuai kebutuhan klinis pasien.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        {/* Sistolik */}
        <div>
          <label htmlFor="sistolik" className="block text-xs font-semibold text-ink mb-1.5">
            Sistolik (mmHg)
          </label>
          <input
            id="sistolik"
            type="number"
            min="60"
            max="260"
            placeholder="mis. 120"
            {...register("sistolik")}
            className="w-full px-3 py-2 text-sm bg-paper border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 tabular-nums min-h-[44px]"
          />
          {errors.sistolik?.message && (
            <p className="text-xs text-danger mt-1 font-medium">{errors.sistolik.message}</p>
          )}
        </div>

        {/* Diastolik */}
        <div>
          <label htmlFor="diastolik" className="block text-xs font-semibold text-ink mb-1.5">
            Diastolik (mmHg)
          </label>
          <input
            id="diastolik"
            type="number"
            min="30"
            max="160"
            placeholder="mis. 80"
            {...register("diastolik")}
            className="w-full px-3 py-2 text-sm bg-paper border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 tabular-nums min-h-[44px]"
          />
          {errors.diastolik?.message && (
            <p className="text-xs text-danger mt-1 font-medium">{errors.diastolik.message}</p>
          )}
        </div>

        {/* Suhu Tubuh */}
        <div>
          <label htmlFor="suhuC" className="block text-xs font-semibold text-ink mb-1.5">
            Suhu Tubuh (°C)
          </label>
          <input
            id="suhuC"
            type="number"
            step="0.1"
            min="30"
            max="45"
            placeholder="mis. 36,5"
            {...register("suhuC")}
            className="w-full px-3 py-2 text-sm bg-paper border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 tabular-nums min-h-[44px]"
          />
          {errors.suhuC?.message && (
            <p className="text-xs text-danger mt-1 font-medium">{errors.suhuC.message}</p>
          )}
        </div>

        {/* Nadi */}
        <div>
          <label htmlFor="nadi" className="block text-xs font-semibold text-ink mb-1.5">
            Denyut Nadi (x/menit)
          </label>
          <input
            id="nadi"
            type="number"
            min="30"
            max="220"
            placeholder="mis. 80"
            {...register("nadi")}
            className="w-full px-3 py-2 text-sm bg-paper border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 tabular-nums min-h-[44px]"
          />
          {errors.nadi?.message && (
            <p className="text-xs text-danger mt-1 font-medium">{errors.nadi.message}</p>
          )}
        </div>

        {/* Napas */}
        <div>
          <label htmlFor="napas" className="block text-xs font-semibold text-ink mb-1.5">
            Laju Pernapasan (x/menit)
          </label>
          <input
            id="napas"
            type="number"
            min="5"
            max="80"
            placeholder="mis. 20"
            {...register("napas")}
            className="w-full px-3 py-2 text-sm bg-paper border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 tabular-nums min-h-[44px]"
          />
          {errors.napas?.message && (
            <p className="text-xs text-danger mt-1 font-medium">{errors.napas.message}</p>
          )}
        </div>

        {/* Berat Badan */}
        <div>
          <label htmlFor="beratBadanKg" className="block text-xs font-semibold text-ink mb-1.5">
            Berat Badan (kg)
          </label>
          <input
            id="beratBadanKg"
            type="number"
            step="0.1"
            min="0.5"
            max="250"
            placeholder="mis. 60,0"
            {...register("beratBadanKg")}
            className="w-full px-3 py-2 text-sm bg-paper border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 tabular-nums min-h-[44px]"
          />
          {errors.beratBadanKg?.message && (
            <p className="text-xs text-danger mt-1 font-medium">{errors.beratBadanKg.message}</p>
          )}
        </div>
      </div>
    </section>
  );
}
