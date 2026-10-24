"use client";

import { Stethoscope } from "lucide-react";
import type { UseFormRegister } from "react-hook-form";
import type { GeneralVisitInput } from "./types";

interface UmumDiagnosisTindakanSectionProps {
  register: UseFormRegister<GeneralVisitInput>;
}

export function UmumDiagnosisTindakanSection({
  register,
}: UmumDiagnosisTindakanSectionProps) {
  return (
    <section className="bg-card border border-line rounded-xl p-5 space-y-4">
      <div className="flex items-center gap-2 border-b border-line pb-2.5">
        <div className="w-8 h-8 rounded-lg bg-teal-50 flex items-center justify-center text-teal-700">
          <Stethoscope size={18} aria-hidden />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-ink">
            Diagnosis & Pelaksanaan/Tindakan
          </h3>
          <p className="text-xs text-ink-2">
            Penetapan diagnosis dan pelaksanaan/tindakan yang diberikan oleh bidan.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="diagnosis"
            className="block text-xs font-semibold text-ink mb-1.5"
          >
            Diagnosis (Opsional)
          </label>
          <textarea
            id="diagnosis"
            rows={2}
            placeholder="mis. ISPA ringan, Gastritis, Mialgia..."
            {...register("diagnosis")}
            className="w-full px-3 py-2 text-sm bg-paper border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 resize-none min-h-16"
          />
        </div>

        <div>
          <label
            htmlFor="tindakan"
            className="block text-xs font-semibold text-ink mb-1.5"
          >
            Pelaksanaan/tindakan (Opsional)
          </label>
          <textarea
            id="tindakan"
            rows={2}
            placeholder="mis. Edukasi hidrasi, kompres hangat, nebulizer..."
            {...register("tindakan")}
            className="w-full px-3 py-2 text-sm bg-paper border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 resize-none min-h-16"
          />
        </div>
      </div>
    </section>
  );
}
