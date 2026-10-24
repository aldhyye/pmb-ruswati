"use client";

import type { UseFormRegister, FieldErrors } from "react-hook-form";
import { Calendar } from "lucide-react";
import type { ImmunizationVisitInput } from "./types";

interface ImunisasiNextScheduleSectionProps {
  tanggalKunjungan: string;
  register: UseFormRegister<ImmunizationVisitInput>;
  errors: FieldErrors<ImmunizationVisitInput>;
}

export function ImunisasiNextScheduleSection({
  tanggalKunjungan,
  register,
  errors,
}: ImunisasiNextScheduleSectionProps) {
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
        <div className="max-w-xs">
          <label
            htmlFor="tanggalBerikutnya"
            className="block text-xs font-semibold text-ink mb-1.5"
          >
            Tanggal Imunisasi Berikutnya (Opsional)
          </label>
          <input
            id="tanggalBerikutnya"
            type="date"
            min={tanggalKunjungan}
            {...register("tanggalBerikutnya")}
            className="w-full px-3 py-2 text-sm bg-paper border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 tabular-nums min-h-[44px]"
          />
          {errors.tanggalBerikutnya?.message && (
            <p className="text-xs text-danger mt-1 font-medium">
              {errors.tanggalBerikutnya.message}
            </p>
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
            className="w-full px-3 py-2 text-sm bg-paper border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 resize-none min-h-[64px]"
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
            className="w-full px-3 py-2 text-sm bg-paper border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 resize-none min-h-[64px]"
          />
        </div>
      </div>
    </section>
  );
}
