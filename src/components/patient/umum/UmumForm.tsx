"use client";

import { useState, useTransition, useRef } from "react";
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
import { submitGeneralVisit } from "./umum-submit-helper";
import { generalVisitSchema } from "@/lib/validation/umum";
import { petakanGalatWizard } from "@/lib/validation/pemetaan-galat";
import type { GeneralActionState } from "@/app/bidan/pasien/[id]/kunjungan/umum/actions";
import { getTodayJakartaYmd } from "@/lib/pregnancy";
import type { DaftarObatDiberikanRef } from "@/components/obat-diberikan/daftar-obat-diberikan";

export function UmumForm({
  patient,
  activeMedicines = [],
  frequentMedicineIds = [],
  mode = "create",
  recordId,
  initialData,
  terakhirDiperbarui,
}: UmumFormProps) {
  const isEditMode = mode === "edit";
  const medicinesRef = useRef<DaftarObatDiberikanRef>(null);
  const isOnline = useOnlineStatus();
  const [isPending, startTransition] = useTransition();
  const [serverState, setServerState] = useState<GeneralActionState>({});
  const [alasanKoreksi, setAlasanKoreksi] = useState("");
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
      tanggalKunjungan: initialData?.tanggalKunjungan ?? maxDate,
      keluhan: initialData?.keluhan ?? "",
      sistolik: initialData?.sistolik ?? null,
      diastolik: initialData?.diastolik ?? null,
      suhuC: initialData?.suhuC ?? null,
      nadi: initialData?.nadi ?? null,
      napas: initialData?.napas ?? null,
      beratBadanKg: initialData?.beratBadanKg ?? null,
      diagnosis: initialData?.diagnosis ?? "",
      tindakan: initialData?.tindakan ?? "",
      medicines: initialData?.medicines ?? [],
    },
  });

  const formValues = useWatch({ control });

  const { draftRestored, clearDraft } = useUmumDraft({
    patientId: patient.id,
    formValues,
    reset,
    disabled: isEditMode,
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

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (medicinesRef.current && !medicinesRef.current.validateCanProceed()) {
      return;
    }
    handleSubmit(
      (data) => {
        setServerState({});
        startTransition(async () => {
          const result = await submitGeneralVisit(patient.id, data, {
            mode,
            recordId,
            alasanKoreksi,
            terakhirDiperbarui,
          });
          if (
            result &&
            ((result.errors && result.errors.length > 0) ||
              (result.fieldErrors && Object.keys(result.fieldErrors).length > 0))
          ) {
            setServerState(result);
            window.scrollTo({ top: 0, behavior: "smooth" });
          } else {
            clearDraft();
          }
        });
      },
      () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
      },
    )(e);
  };

  const pemetaan = petakanGalatWizard({
    clientErrors: errors,
    serverErrors: serverState.errors,
    serverFieldErrors: serverState.fieldErrors,
  });

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto space-y-6">
      <div>
        <Link
          href={
            isEditMode && recordId
              ? `/bidan/pasien/${patient.id}/kunjungan/${recordId}`
              : `/bidan/pasien/${patient.id}/kunjungan/baru`
          }
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-2 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded p-1"
        >
          <ArrowLeft size={16} aria-hidden />
          <span>{isEditMode ? "Kembali ke Detail Kunjungan" : "Kembali ke Pilih Jenis Kunjungan"}</span>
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

      {pemetaan.daftarPesanRingkasan.length > 0 && (
        <div
          role="alert"
          aria-live="assertive"
          className="p-4 rounded-sm border border-danger bg-danger-bg space-y-1.5"
        >
          <div className="flex items-center gap-2 text-danger font-medium text-sm">
            <AlertCircle size={18} aria-hidden />
            <span>Mohon periksa isian formulir:</span>
          </div>
          <ul className="list-disc list-inside space-y-1 text-xs text-danger pl-1">
            {pemetaan.daftarPesanRingkasan.map((item, idx) => {
              const handleClick = () => {
                if (item.id) {
                  const el = document.getElementById(item.id);
                  el?.focus();
                  el?.scrollIntoView({ behavior: "smooth", block: "center" });
                }
              };
              return (
                <li key={idx}>
                  {item.id ? (
                    <button
                      type="button"
                      onClick={handleClick}
                      className="text-left underline hover:text-danger/80 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-danger"
                    >
                      {item.teks}
                    </button>
                  ) : (
                    <span>{item.teks}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <form
        onSubmit={handleFormSubmit}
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
          ref={medicinesRef}
          control={control}
          setValue={setValue}
          watch={watch}
          activeMedicines={activeMedicines}
          frequentMedicineIds={frequentMedicineIds}
          itemErrors={pemetaan.galatPerBarisObat}
        />


        {isEditMode && (
          <div className="space-y-1.5 pt-2">
            <label htmlFor="alasan-koreksi-umum" className="block text-xs font-semibold text-ink">
              Alasan koreksi (opsional)
            </label>
            <input
              id="alasan-koreksi-umum"
              type="text"
              value={alasanKoreksi}
              onChange={(e) => setAlasanKoreksi(e.target.value)}
              placeholder="Contoh: Salah ketik tekanan darah"
              maxLength={200}
              className="w-full h-11 px-3 bg-card border border-line rounded-lg text-sm text-ink placeholder:text-ink-2/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
            />
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-line sticky bottom-0 sm:static bg-card sm:bg-transparent -mx-5 px-5 sm:mx-0 sm:px-0 py-3 sm:py-0 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:pb-0 z-10">
          <Link
            href={
              isEditMode && recordId
                ? `/bidan/pasien/${patient.id}/kunjungan/${recordId}`
                : `/bidan/pasien/${patient.id}`
            }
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
                : isEditMode
                  ? "Simpan Perubahan"
                  : "Simpan Rekam Medis Umum"}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
}
