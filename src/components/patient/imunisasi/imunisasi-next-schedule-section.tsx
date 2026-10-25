"use client";

import type { UseFormRegister, FieldErrors, UseFormSetValue } from "react-hook-form";
import { Calendar } from "lucide-react";
import type { ImmunizationVisitInput } from "./types";
import { addMonths } from "@/lib/tanggal";

interface ImunisasiNextScheduleSectionProps {
  tanggalKunjungan: string;
  register: UseFormRegister<ImmunizationVisitInput>;
  setValue?: UseFormSetValue<ImmunizationVisitInput>;
  errors: FieldErrors<ImmunizationVisitInput>;
}

export function ImunisasiNextScheduleSection({
  tanggalKunjungan,
  register,
  setValue,
  errors,
}: ImunisasiNextScheduleSectionProps) {
  const minDate = (() => {
    if (!tanggalKunjungan) return undefined;
    const parts = tanggalKunjungan.split("-").map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return undefined;
    const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
    d.setUTCDate(d.getUTCDate() + 1);
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, "0");
    const day = String(d.getUTCDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  })();

  return (
    <section className="bg-card border border-line rounded-xl p-5 space-y-4">
      <div className="flex items-center gap-2 border-b border-line pb-3">
        <div className="w-8 h-8 rounded-lg bg-teal-50 flex items-center justify-center text-teal-700">
          <Calendar size={18} aria-hidden />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-ink">Jadwal Berikutnya & Catatan</h3>
          <p className="text-xs text-ink-2">
            Rencana tanggal imunisasi atau penimbangan berikutnya serta catatan bidan.
          </p>
        </div>
      </div>

      <div className="space-y-4">
        <div className="max-w-md">
          <label
            htmlFor="tanggalBerikutnya"
            className="block text-xs font-semibold text-ink mb-1.5"
          >
            Tanggal Imunisasi Berikutnya (Opsional)
          </label>
          <input
            id="tanggalBerikutnya"
            type="date"
            min={minDate}
            {...register("tanggalBerikutnya")}
            className="w-full px-3 py-2 text-base bg-paper border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 tabular-nums min-h-12"
          />
          {errors.tanggalBerikutnya?.message && (
            <p className="text-xs text-danger mt-1 font-medium">
              {errors.tanggalBerikutnya.message}
            </p>
          )}

          {setValue && (
            <div className="flex flex-wrap items-center gap-2 mt-2.5">
              <span className="text-xs text-ink-2 font-medium">Pintasan:</span>
              {[1, 2, 3, 6].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setValue("tanggalBerikutnya", addMonths(tanggalKunjungan, m), {
                      shouldValidate: true,
                      shouldDirty: true,
                    });
                  }}
                  className="px-3 py-2 text-xs font-medium rounded-lg border border-line bg-card hover:bg-sunken hover:border-teal-700 text-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-12 flex items-center justify-center"
                >
                  {m} bulan
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <label
            htmlFor="keluhan"
            className="block text-xs font-semibold text-ink mb-1.5"
          >
            Keluhan Anak / Ibu (Opsional)
          </label>
          <textarea
            id="keluhan"
            rows={2}
            placeholder="mis. Demam ringan setelah imunisasi sebelumnya, nafsu makan berkurang..."
            {...register("keluhan")}
            className="w-full px-3 py-2 text-sm bg-paper border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 resize-none min-h-16"
          />
        </div>

        <div>
          <label
            htmlFor="catatan"
            className="block text-xs font-semibold text-ink mb-1.5"
          >
            Catatan Bidan / Pesan Kesehatan (Opsional)
          </label>
          <textarea
            id="catatan"
            rows={2}
            placeholder="mis. Edukasi kompres air hangat bila demam paska vaksin, ASI eksklusif..."
            {...register("catatan")}
            className="w-full px-3 py-2 text-sm bg-paper border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 resize-none min-h-16"
          />
        </div>
      </div>
    </section>
  );
}
