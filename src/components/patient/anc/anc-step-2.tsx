import React from "react";
import type { UseFormRegister, UseFormSetValue, FieldErrors } from "react-hook-form";
import type { AncVisitInput } from "@/lib/validation/anc";
import { FormField } from "@/components/ui/FormField";
import { Button } from "@/components/ui/Button";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { STATUS_TD_OPTIONS, getStatusTdKeterangan } from "@/lib/td";
import type { hitungGpa } from "@/lib/gpa";
import type { PregnancyHistoryRecordItem } from "@/app/bidan/pasien/[id]/riwayat-kehamilan/actions";
import { AncHistorySection } from "./anc-history-section";

interface AncStep2Props {
  register: UseFormRegister<AncVisitInput>;
  setValue: UseFormSetValue<AncVisitInput>;
  errors: FieldErrors<AncVisitInput>;
  formValues: Partial<AncVisitInput>;
  isFirstAnc: boolean;
  patientId: string;
  gpaResult: ReturnType<typeof hitungGpa>;
  savedHistories: PregnancyHistoryRecordItem[];
  draftHistories: PregnancyHistoryRecordItem[];
  setDraftHistories: React.Dispatch<React.SetStateAction<PregnancyHistoryRecordItem[]>>;
  activeHistories: PregnancyHistoryRecordItem[];
  riwayatPilihan: "" | "PERTAMA" | "ADA_RIWAYAT";
  setRiwayatPilihan: (val: "" | "PERTAMA" | "ADA_RIWAYAT") => void;
  riwayatError: string | null;
  setRiwayatError: (err: string | null) => void;
  onOpenAddHistory: () => void;
  onOpenEditHistory: (h: PregnancyHistoryRecordItem) => void;
  onBack: () => void;
  onNext: () => void;
}

export function AncStep2({
  register,
  setValue,
  errors,
  formValues,
  isFirstAnc,
  patientId,
  gpaResult,
  savedHistories,
  draftHistories,
  setDraftHistories,
  activeHistories,
  riwayatPilihan,
  setRiwayatPilihan,
  riwayatError,
  setRiwayatError,
  onOpenAddHistory,
  onOpenEditHistory,
  onBack,
  onNext,
}: AncStep2Props) {
  return (
    <div className="bg-card border border-line rounded-lg p-5 sm:p-6 space-y-8">
      {/* Bagian 1: Pemeriksaan kandungan */}
      <div className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-ink">
            Pemeriksaan kandungan
          </h2>
          <p className="text-xs text-ink-2 mt-0.5">
            Tinggi fundus dan denyut jantung janin saat kunjungan (opsional).
          </p>
        </div>

        {/* TFU & DJJ berdampingan dua kolom */}
        <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-4">
          <FormField
            id="anc-tinggiFundusCm"
            label="Tinggi fundus (TFU, cm)"
            type="number"
            step="0.5"
            placeholder="Contoh: 24"
            error={errors.tinggiFundusCm?.message}
            {...register("tinggiFundusCm")}
          />
          <FormField
            id="anc-djj"
            label="DJJ (per menit)"
            type="number"
            placeholder="Contoh: 140"
            error={errors.djj?.message}
            {...register("djj")}
          />
        </div>
      </div>

      {/* Bagian 2: Imunisasi Td */}
      <div className="pt-8 border-t border-line space-y-3">
        <div>
          <h2 className="text-base font-semibold text-ink">
            Imunisasi Td
          </h2>
          <p className="text-xs text-ink-2 mt-0.5">
            Status imunisasi Tetanus difteri saat kunjungan (opsional).
          </p>
        </div>

        {/* SegmentedControl enam pilihan T0, T1, T2, T3, T4, T5 */}
        <div
          role="radiogroup"
          aria-label="Status Imunisasi Td"
          className="grid grid-cols-3 sm:grid-cols-6 gap-2"
        >
          {STATUS_TD_OPTIONS.map((opt) => {
            const isSelected = formValues.statusTd === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => {
                  setValue(
                    "statusTd",
                    isSelected ? undefined : opt.value,
                    { shouldValidate: true, shouldDirty: true },
                  );
                }}
                className={`min-h-12 px-3 py-2 text-sm font-semibold rounded-lg border transition-all cursor-pointer flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 ${
                  isSelected
                    ? "bg-teal-700 text-white border-teal-700"
                    : "bg-card text-ink border-line hover:bg-sunken/60"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Tepat di bawahnya satu baris keterangan sesuai pilihan */}
        <p className="text-xs text-ink-2 min-h-4">
          {formValues.statusTd
            ? getStatusTdKeterangan(formValues.statusTd)
            : "Belum ada imunisasi Td yang dipilih (opsional)."}
        </p>
        {errors.statusTd && (
          <p className="text-xs text-danger leading-tight">
            {errors.statusTd.message}
          </p>
        )}
      </div>

      {/* Bagian 3: Riwayat kehamilan */}
      <AncHistorySection
        isFirstAnc={isFirstAnc}
        patientId={patientId}
        gpaResult={gpaResult}
        savedHistories={savedHistories}
        draftHistories={draftHistories}
        setDraftHistories={setDraftHistories}
        activeHistories={activeHistories}
        riwayatPilihan={riwayatPilihan}
        setRiwayatPilihan={setRiwayatPilihan}
        riwayatError={riwayatError}
        setRiwayatError={setRiwayatError}
        onOpenAddHistory={onOpenAddHistory}
        onOpenEditHistory={onOpenEditHistory}
      />

      {/* Tombol Navigasi Langkah 2: menempel di bawah layar pada HP */}
      <div className="sticky bottom-0 bg-card border-t border-line -mx-5 -mb-5 sm:static sm:mx-0 sm:mb-0 sm:border-0 p-4 sm:p-0 sm:pt-6 sm:border-t sm:border-line pb-[calc(1rem+env(safe-area-inset-bottom))] sm:pb-0 flex items-center justify-between z-10">
        <Button
          type="button"
          variant="ghost"
          onClick={onBack}
          className="min-h-12 px-4 text-xs font-semibold"
        >
          <ArrowLeft size={16} className="mr-1.5" aria-hidden />
          <span>Kembali</span>
        </Button>

        <Button
          type="button"
          variant="primary"
          onClick={onNext}
          className="min-h-12 w-auto"
        >
          <span>Lanjut: Tinjau</span>
          <ArrowRight size={16} aria-hidden />
        </Button>
      </div>
    </div>
  );
}
