import React from "react";
import type { UseFormRegister, FieldErrors } from "react-hook-form";
import { FormField } from "@/components/ui/FormField";
import {
  CARA_PERSALINAN_LABELS,
  PENOLONG_PERSALINAN_LABELS,
  type CaraPersalinan,
  type PenolongPersalinan,
} from "@/lib/pregnancy-history-utils";
import type { PregnancyHistoryActionState } from "@/app/bidan/pasien/[id]/riwayat-kehamilan/actions";
import type { PregnancyHistoryFormValues } from "./pregnancy-history-types";

interface PregnancyHistoryFieldsBirthProps {
  register: UseFormRegister<PregnancyHistoryFormValues>;
  errors: FieldErrors<PregnancyHistoryFormValues>;
  serverState: PregnancyHistoryActionState;
  isLahirHidup: boolean;
}

export function PregnancyHistoryFieldsBirth({
  register,
  errors,
  serverState,
  isLahirHidup,
}: PregnancyHistoryFieldsBirthProps) {
  return (
    <div className="space-y-4 pt-2 border-t border-line">
      {/* Kembar */}
      <label className="flex items-center gap-2.5 cursor-pointer select-none">
        <input
          type="checkbox"
          id="hist-kembar"
          className="w-4 h-4 rounded text-teal-700 border-line focus:ring-teal-700"
          {...register("kembar")}
        />
        <span className="text-sm font-medium text-ink">
          Kehamilan kembar
        </span>
      </label>

      {/* Berat Lahir (gram): WAJIB untuk Lahir Hidup, OPSIONAL untuk Lahir Mati */}
      <FormField
        id="hist-beratLahirGram"
        label={
          isLahirHidup
            ? "Berat Lahir (gram, 200 - 7000) *"
            : "Berat Lahir (gram, 200 - 7000, opsional)"
        }
        type="number"
        placeholder="Contoh: 3100"
        error={
          errors.beratLahirGram?.message ||
          serverState.fieldErrors?.beratLahirGram?.[0]
        }
        {...register("beratLahirGram")}
      />

      {/* Cara Persalinan (WAJIB untuk Lahir Hidup, OPSIONAL untuk Lahir Mati) */}
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="hist-caraPersalinan"
          className="text-sm font-medium text-ink leading-tight"
        >
          Cara Persalinan {isLahirHidup ? <span className="text-danger">*</span> : <span className="text-xs text-ink-2 font-normal">(opsional)</span>}
        </label>
        <select
          id="hist-caraPersalinan"
          aria-invalid={!!errors.caraPersalinan}
          className="w-full min-h-12 px-3 py-2 text-sm text-ink bg-white border border-line rounded-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700 focus-visible:ring-offset-2 transition-colors cursor-pointer"
          {...register("caraPersalinan")}
        >
          <option value="">Pilih cara persalinan...</option>
          {(Object.keys(CARA_PERSALINAN_LABELS) as CaraPersalinan[]).map((c) => (
            <option key={c} value={c}>
              {CARA_PERSALINAN_LABELS[c]}
            </option>
          ))}
        </select>
        {errors.caraPersalinan && (
          <p className="text-xs text-danger leading-tight">
            {errors.caraPersalinan.message}
          </p>
        )}
      </div>

      {/* Penolong Persalinan (WAJIB untuk Lahir Hidup, OPSIONAL untuk Lahir Mati) */}
      <div className="flex flex-col gap-1.5 pt-2 border-t border-line">
        <label
          htmlFor="hist-penolong"
          className="text-sm font-medium text-ink leading-tight"
        >
          Penolong Persalinan / Tindakan {isLahirHidup ? <span className="text-danger">*</span> : <span className="text-xs text-ink-2 font-normal">(opsional)</span>}
        </label>
        <select
          id="hist-penolong"
          aria-invalid={!!errors.penolong}
          className="w-full min-h-12 px-3 py-2 text-sm text-ink bg-white border border-line rounded-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700 focus-visible:ring-offset-2 transition-colors cursor-pointer"
          {...register("penolong")}
        >
          <option value="">Pilih penolong persalinan...</option>
          {(Object.keys(PENOLONG_PERSALINAN_LABELS) as PenolongPersalinan[]).map((p) => (
            <option key={p} value={p}>
              {PENOLONG_PERSALINAN_LABELS[p]}
            </option>
          ))}
        </select>
        {errors.penolong && (
          <p className="text-xs text-danger leading-tight">
            {errors.penolong.message}
          </p>
        )}
      </div>
    </div>
  );
}
