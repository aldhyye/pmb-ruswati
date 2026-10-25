import React from "react";
import type { UseFormRegister, FieldErrors, UseFormHandleSubmit } from "react-hook-form";
import { FormField } from "@/components/ui/FormField";
import { Button } from "@/components/ui/Button";
import { AlertCircle, AlertTriangle } from "lucide-react";
import type { HasilKehamilan } from "@/lib/pregnancy-history-utils";
import type { PregnancyHistoryActionState } from "@/app/bidan/pasien/[id]/riwayat-kehamilan/actions";
import type { PregnancyHistoryFormValues } from "./pregnancy-history-types";
import { PregnancyHistoryFieldsBirth } from "./pregnancy-history-fields-birth";

interface PregnancyHistoryStage2Props {
  watchedHasil: HasilKehamilan;
  onGoToStage1: () => void;
  allErrors: string[];
  register: UseFormRegister<PregnancyHistoryFormValues>;
  errors: FieldErrors<PregnancyHistoryFormValues>;
  serverState: PregnancyHistoryActionState;
  showKeguguranWarning: boolean;
  isKeguguran: boolean;
  isLahirHidup: boolean;
  handleSubmit: UseFormHandleSubmit<PregnancyHistoryFormValues>;
  onSubmit: (data: PregnancyHistoryFormValues) => void;
  onClose: () => void;
  isPending: boolean;
  isEdit: boolean;
}

export function PregnancyHistoryStage2({
  watchedHasil,
  onGoToStage1,
  allErrors,
  register,
  errors,
  serverState,
  showKeguguranWarning,
  isKeguguran,
  isLahirHidup,
  handleSubmit,
  onSubmit,
  onClose,
  isPending,
  isEdit,
}: PregnancyHistoryStage2Props) {
  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="overflow-y-auto p-5 space-y-4 text-sm scroll-pb-24"
    >
      {/* Indikator Hasil Terpilih & Tautan Ganti Hasil */}
      <div className="p-3 rounded-md bg-sunken border border-line flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="text-ink-2">Hasil kehamilan:</span>
          <span className="font-semibold text-ink">
            {watchedHasil === "LAHIR_HIDUP" && "Lahir hidup"}
            {watchedHasil === "LAHIR_MATI" && "Lahir mati"}
            {watchedHasil === "KEGUGURAN" && "Keguguran"}
          </span>
        </div>
        <button
          type="button"
          onClick={onGoToStage1}
          className="text-teal-700 hover:text-teal-800 font-semibold underline underline-offset-2 p-1 cursor-pointer"
        >
          Ganti hasil
        </button>
      </div>

      {allErrors.length > 0 && (
        <div
          role="alert"
          className="p-3.5 rounded-sm border border-danger bg-danger-bg space-y-1 text-xs text-danger"
        >
          <div className="flex items-center gap-1.5 font-semibold">
            <AlertCircle size={15} aria-hidden />
            <span>Periksa kembali isian Anda:</span>
          </div>
          <ul className="list-disc list-inside space-y-0.5 pl-1">
            {allErrors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Tahun Kejadian */}
      <FormField
        id="hist-tahun"
        label="Tahun Kejadian"
        type="number"
        placeholder="Contoh: 2023"
        error={errors.tahun?.message || serverState.fieldErrors?.tahun?.[0]}
        {...register("tahun")}
      />

      {/* Usia Kehamilan Saat Kejadian */}
      <FormField
        id="hist-usiaKehamilanMinggu"
        label="Usia Kehamilan Saat Kejadian (minggu, opsional)"
        type="number"
        placeholder="Contoh: 38"
        error={
          errors.usiaKehamilanMinggu?.message ||
          serverState.fieldErrors?.usiaKehamilanMinggu?.[0]
        }
        {...register("usiaKehamilanMinggu")}
      />

      {/* Teks Bantuan Keguguran >= 20 minggu (Non-blocking) */}
      {showKeguguranWarning && (
        <div
          role="status"
          className="flex items-start gap-2 p-3 rounded-md border border-warning/40 bg-warning-bg text-warning text-xs"
        >
          <AlertTriangle size={16} className="shrink-0 mt-0.5" aria-hidden />
          <span>
            Biasanya keguguran terjadi sebelum 20 minggu. Pastikan hasil sudah benar.
          </span>
        </div>
      )}

      {/* Field Khusus Lahir Hidup dan Lahir Mati (TIDAK ADA pada Keguguran) */}
      {!isKeguguran && (
        <PregnancyHistoryFieldsBirth
          register={register}
          errors={errors}
          serverState={serverState}
          isLahirHidup={isLahirHidup}
        />
      )}

      {/* Masalah / Komplikasi (Opsional untuk semua hasil) */}
      <div className="flex flex-col gap-1.5 pt-2 border-t border-line">
        <label
          htmlFor="hist-masalah"
          className="text-sm font-medium text-ink leading-tight"
        >
          Masalah / Komplikasi (Opsional)
        </label>
        <textarea
          id="hist-masalah"
          rows={2}
          placeholder="Contoh: Perdarahan pascapersalinan, preeklamsia, tidak ada"
          className="w-full px-3 py-2 text-sm text-ink bg-white border border-line rounded-sm placeholder:text-line-strong focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700 focus-visible:ring-offset-2 transition-colors"
          {...register("masalah")}
        />
      </div>

      {/* Tombol Aksi */}
      <div className="pt-3 border-t border-line flex items-center justify-end gap-3 sticky bottom-0 bg-card -mx-5 px-5 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] z-10">
        <Button
          type="button"
          variant="secondary"
          onClick={onClose}
          disabled={isPending}
        >
          Batal
        </Button>
        <Button
          type="submit"
          variant="primary"
          disabled={isPending}
          aria-busy={isPending}
        >
          {isPending
            ? "Menyimpan…"
            : isEdit
            ? "Simpan Perubahan"
            : "Simpan Riwayat"}
        </Button>
      </div>
    </form>
  );
}
