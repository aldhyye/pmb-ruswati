"use client";

import { useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { ArrowLeft, Save, AlertCircle, WifiOff, RotateCcw } from "lucide-react";
import type { UmumFormProps, GeneralVisitInput } from "./types";
import { useUmumDraft } from "./use-umum-draft";
import { useOnlineStatus } from "@/components/patient/anc/use-online-status";
import { UmumVitalsSection } from "./umum-vitals-section";
import { UmumDiagnosisTindakanSection } from "./umum-diagnosis-tindakan-section";
import { UmumMedicinesSection } from "./umum-medicines-section";
import { UmumHeader } from "./umum-header";
import { createGeneralVisitAction } from "@/app/bidan/pasien/[id]/kunjungan/umum/actions";
import { generalVisitSchema } from "@/lib/validation/umum";
import { extractAlertErrors } from "@/lib/validation/helpers";
import { getTodayJakartaYmd } from "@/lib/pregnancy";

export function UmumForm({
  patient,
  activeMedicines = [],
  frequentMedicineIds = [],
}: UmumFormProps) {
  const isOnline = useOnlineStatus();
  const [isPending, startTransition] = useTransition();
  const [serverErrors, setServerErrors] = useState<string[]>([]);
  const maxDate = getTodayJakartaYmd();

  const {
    register,
    control,
    reset,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<GeneralVisitInput>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(generalVisitSchema) as any,
    defaultValues: {
      tanggalKunjungan: maxDate,
      keluhan: "",
      sistolik: null,
      diastolik: null,
      suhuC: null,
      nadi: null,
      napas: null,
      beratBadanKg: null,
      diagnosis: "",
      tindakan: "",
      medicines: [],
    },
  });

  const formValues = useWatch({ control });

  const { draftRestored, clearDraft } = useUmumDraft({
    patientId: patient.id,
    formValues,
    reset,
  });

  const handleResetDraft = () => {
    clearDraft();
    reset({
      tanggalKunjungan: maxDate,
      keluhan: "",
      sistolik: null,
      diastolik: null,
      suhuC: null,
      nadi: null,
      napas: null,
      beratBadanKg: null,
      diagnosis: "",
      tindakan: "",
      medicines: [],
    });
  };

  const onSubmit = (data: GeneralVisitInput) => {
    setServerErrors([]);
    startTransition(async () => {
      const formData = new FormData();
      formData.set("tanggalKunjungan", data.tanggalKunjungan);
      formData.set("keluhan", data.keluhan);

      if (
        data.sistolik !== undefined &&
        data.sistolik !== null &&
        String(data.sistolik).trim() !== ""
      ) {
        formData.set("sistolik", String(data.sistolik));
      }
      if (
        data.diastolik !== undefined &&
        data.diastolik !== null &&
        String(data.diastolik).trim() !== ""
      ) {
        formData.set("diastolik", String(data.diastolik));
      }
      if (
        data.suhuC !== undefined &&
        data.suhuC !== null &&
        String(data.suhuC).trim() !== ""
      ) {
        formData.set("suhuC", String(data.suhuC));
      }
      if (
        data.nadi !== undefined &&
        data.nadi !== null &&
        String(data.nadi).trim() !== ""
      ) {
        formData.set("nadi", String(data.nadi));
      }
      if (
        data.napas !== undefined &&
        data.napas !== null &&
        String(data.napas).trim() !== ""
      ) {
        formData.set("napas", String(data.napas));
      }
      if (
        data.beratBadanKg !== undefined &&
        data.beratBadanKg !== null &&
        String(data.beratBadanKg).trim() !== ""
      ) {
        formData.set("beratBadanKg", String(data.beratBadanKg));
      }
      if (data.diagnosis) formData.set("diagnosis", data.diagnosis);
      if (data.tindakan) formData.set("tindakan", data.tindakan);
      if (data.medicines && data.medicines.length > 0) {
        formData.set("medicinesJson", JSON.stringify(data.medicines));
      }

      const result = await createGeneralVisitAction(patient.id, {}, formData);
      if (result?.errors && result.errors.length > 0) {
        setServerErrors(result.errors);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        clearDraft();
      }
    });
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto space-y-6">
      <div>
        <Link
          href={`/bidan/pasien/${patient.id}/kunjungan/baru`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-2 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded p-1"
        >
          <ArrowLeft size={16} aria-hidden />
          <span>Kembali ke Pilih Jenis Kunjungan</span>
        </Link>
      </div>

      {!isOnline && (
        <div
          role="status"
          className="p-3 bg-warning-bg border border-warning/40 rounded-lg flex items-center gap-2 text-warning text-xs font-medium"
        >
          <WifiOff size={16} aria-hidden />
          <span>Koneksi internet terputus. Data disimpan di draf lokal perangkat Anda.</span>
        </div>
      )}

      {draftRestored && (
        <div className="p-3 bg-teal-50 border border-teal-200 rounded-lg flex items-center justify-between gap-2 text-teal-800 text-xs">
          <span>Draf pemeriksaan umum sebelumnya berhasil dipulihkan otomatis.</span>
          <button
            type="button"
            onClick={handleResetDraft}
            className="inline-flex items-center gap-1 text-danger font-medium hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger rounded"
          >
            <RotateCcw size={14} aria-hidden />
            <span>Buang Draf</span>
          </button>
        </div>
      )}

      {(() => {
        const allAlertErrors = extractAlertErrors(errors as Record<string, unknown>, serverErrors);
        if (allAlertErrors.length === 0) return null;
        return (
          <div
            role="alert"
            className="p-3 bg-danger-bg border border-danger/30 rounded-lg text-xs text-danger space-y-1"
          >
            {allAlertErrors.map((err, i) => (
              <div key={i} className="flex items-center gap-1.5">
                <AlertCircle size={14} aria-hidden />
                <span>{err}</span>
              </div>
            ))}
          </div>
        );
      })()}

      <form
        onSubmit={handleSubmit(onSubmit, () => {
          window.scrollTo({ top: 0, behavior: "smooth" });
        })}
        noValidate
        className="space-y-6 scroll-pb-28 pb-4"
      >
        <UmumHeader
          patient={patient}
          maxDate={maxDate}
          register={register}
          errors={errors}
        />

        <UmumVitalsSection register={register} errors={errors} />

        <UmumDiagnosisTindakanSection register={register} />

        <UmumMedicinesSection
          control={control}
          setValue={setValue}
          watch={watch}
          activeMedicines={activeMedicines}
          frequentMedicineIds={frequentMedicineIds}
        />


        <div className="flex items-center justify-end gap-3 pt-4 border-t border-line sticky bottom-0 sm:static bg-card sm:bg-transparent -mx-5 px-5 sm:mx-0 sm:px-0 py-3 sm:py-0 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:pb-0 z-10">
          <Link
            href={`/bidan/pasien/${patient.id}`}
            className="px-4 py-2.5 text-xs font-semibold text-ink-2 hover:text-ink bg-sunken rounded-xl border border-line transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-12 flex items-center justify-center"
          >
            Batal
          </Link>
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-12"
          >
            <Save size={16} aria-hidden />
            <span>
              {isPending
                ? "Menyimpan..."
                : "Simpan Rekam Medis Umum"}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
}
