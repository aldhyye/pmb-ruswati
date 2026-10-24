"use client";

import { useActionState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import Link from "next/link";
import { ArrowLeft, Save, AlertCircle, WifiOff, RotateCcw } from "lucide-react";
import type { ImunisasiFormProps, ImmunizationVisitInput } from "./types";
import { useImunisasiDraft } from "./use-imunisasi-draft";
import { useOnlineStatus } from "@/components/patient/anc/use-online-status";
import { ImunisasiHeader } from "./imunisasi-header";
import { ImunisasiVaksinSection } from "./imunisasi-vaksin-section";
import { ImunisasiGrowthSection } from "./imunisasi-growth-section";
import { ImunisasiNextScheduleSection } from "./imunisasi-next-schedule-section";
import { createImmunizationVisitAction, type ImunisasiActionState } from "@/app/bidan/pasien/[id]/kunjungan/imunisasi/actions";
import { getTodayJakartaYmd } from "@/lib/pregnancy";

const initialState: ImunisasiActionState = {};

export function ImunisasiForm({ patient, lastGrowth }: ImunisasiFormProps) {
  const isOnline = useOnlineStatus();
  const [isPending, startTransition] = useTransition();
  const maxDate = getTodayJakartaYmd();

  const [state, formAction] = useActionState(
    (prevState: ImunisasiActionState, formData: FormData) =>
      createImmunizationVisitAction(patient.id, prevState, formData),
    initialState,
  );

  const {
    register,
    control,
    reset,
    handleSubmit,
    formState: { errors },
  } = useForm<ImmunizationVisitInput>({
    defaultValues: {
      tanggalKunjungan: maxDate,
      tanggalLahirPasien: patient.tanggalLahir,
      doses: [],
      beratBadanKg: null,
      tinggiBadanCm: null,
      lingkarKepalaCm: null,
      tanggalBerikutnya: "",
      keluhan: "",
      catatan: "",
    },
  });

  const formValues = useWatch({ control });
  const tanggalKunjungan = useWatch({ control, name: "tanggalKunjungan" }) || maxDate;
  const watchDoses = useWatch({ control, name: "doses" });

  const { draftRestored, clearDraft } = useImunisasiDraft({
    patientId: patient.id,
    formValues,
    reset,
  });

  const handleResetDraft = () => {
    clearDraft();
    reset({
      tanggalKunjungan: maxDate,
      tanggalLahirPasien: patient.tanggalLahir,
      doses: [],
      beratBadanKg: null,
      tinggiBadanCm: null,
      lingkarKepalaCm: null,
      tanggalBerikutnya: "",
      keluhan: "",
      catatan: "",
    });
  };

  const onSubmit = (data: ImmunizationVisitInput) => {
    startTransition(() => {
      const formData = new FormData();
      formData.set("tanggalKunjungan", data.tanggalKunjungan);
      formData.set("dosesJson", JSON.stringify(data.doses || []));
      if (data.beratBadanKg !== null && data.beratBadanKg !== undefined && data.beratBadanKg !== "") {
        formData.set("beratBadanKg", String(data.beratBadanKg));
      }
      if (data.tinggiBadanCm !== null && data.tinggiBadanCm !== undefined && data.tinggiBadanCm !== "") {
        formData.set("tinggiBadanCm", String(data.tinggiBadanCm));
      }
      if (data.lingkarKepalaCm !== null && data.lingkarKepalaCm !== undefined && data.lingkarKepalaCm !== "") {
        formData.set("lingkarKepalaCm", String(data.lingkarKepalaCm));
      }
      if (data.tanggalBerikutnya) {
        formData.set("tanggalBerikutnya", data.tanggalBerikutnya);
      }
      if (data.keluhan) formData.set("keluhan", data.keluhan);
      if (data.catatan) formData.set("catatan", data.catatan);

      clearDraft();
      formAction(formData);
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
          <span>Draf pemeriksaan sebelumnya berhasil dipulihkan otomatis.</span>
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

      {state.errors && state.errors.length > 0 && (
        <div
          role="alert"
          className="p-3 bg-danger-bg border border-danger/30 rounded-lg text-xs text-danger space-y-1"
        >
          {state.errors.map((err, i) => (
            <div key={i} className="flex items-center gap-1.5">
              <AlertCircle size={14} aria-hidden />
              <span>{err}</span>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <ImunisasiHeader
          patient={patient}
          tanggalKunjungan={tanggalKunjungan}
          register={register}
          errors={errors}
          maxDate={maxDate}
        />

        <ImunisasiVaksinSection
          control={control}
          register={register}
          errors={errors}
          watchDoses={watchDoses}
        />

        <ImunisasiGrowthSection
          tanggalLahir={patient.tanggalLahir}
          tanggalKunjungan={tanggalKunjungan}
          register={register}
          errors={errors}
          lastGrowth={lastGrowth}
        />

        <ImunisasiNextScheduleSection
          tanggalKunjungan={tanggalKunjungan}
          register={register}
          errors={errors}
        />

        <div className="flex items-center justify-end gap-3 pt-2">
          <Link
            href={`/bidan/pasien/${patient.id}`}
            className="px-4 py-2.5 text-xs font-semibold text-ink-2 hover:text-ink bg-sunken rounded-xl border border-line transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-[44px] flex items-center"
          >
            Batal
          </Link>
          <button
            type="submit"
            disabled={isPending || !isOnline}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-[44px]"
          >
            <Save size={16} aria-hidden />
            <span>{isPending ? "Menyimpan..." : "Simpan Rekam Medis Imunisasi"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
