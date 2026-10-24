"use client";

import React, { useState, useEffect, useTransition } from "react";
import { useForm, useWatch, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { pregnancyHistorySchema } from "@/lib/validation/riwayat-kehamilan";
import {
  createPregnancyHistoryAction,
  updatePregnancyHistoryAction,
  type PregnancyHistoryRecordItem,
  type PregnancyHistoryActionState,
} from "@/app/bidan/pasien/[id]/riwayat-kehamilan/actions";
import {
  CARA_PERSALINAN_LABELS,
  PENOLONG_PERSALINAN_LABELS,
  type CaraPersalinan,
  type PenolongPersalinan,
  type HasilKehamilan,
} from "@/lib/pregnancy-history-utils";
import { FormField } from "@/components/ui/FormField";
import { Button } from "@/components/ui/Button";
import {
  X,
  AlertCircle,
  AlertTriangle,
  Baby,
  HeartCrack,
} from "lucide-react";

export type PregnancyHistoryFormValues = {
  tahun: string;
  hasil: HasilKehamilan;
  usiaKehamilanMinggu?: string;
  kembar?: boolean;
  beratLahirGram?: string;
  caraPersalinan?: CaraPersalinan;
  penolong?: PenolongPersalinan;
  masalah?: string;
  tahunLahirPasien?: number;
};

interface PregnancyHistoryDialogProps {
  isOpen: boolean;
  onClose: () => void;
  patientId: string;
  patientTahunLahir?: number;
  initialData?: PregnancyHistoryRecordItem | null;
  onSuccess?: (savedRecord: PregnancyHistoryRecordItem) => void;
  onSaveDraft?: (draftRecord: PregnancyHistoryRecordItem) => void;
}

export function PregnancyHistoryDialog({
  isOpen,
  onClose,
  patientId,
  patientTahunLahir,
  initialData,
  onSuccess,
  onSaveDraft,
}: PregnancyHistoryDialogProps) {
  const [isPending, startTransition] = useTransition();
  const [serverState, setServerState] = useState<PregnancyHistoryActionState>({});

  const isEdit = Boolean(initialData);
  // Mode ubah langsung membuka tahap 2 sesuai hasil tersimpan
  const [stage, setStage] = useState<1 | 2>(isEdit ? 2 : 1);
  const [changeNotification, setChangeNotification] = useState<string | null>(null);

  // Sinkronkan stage dan status saat modal dibuka atau initialData berganti
  const [prevData, setPrevData] = useState(initialData);
  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);
  if (isOpen !== prevIsOpen || initialData !== prevData) {
    setPrevIsOpen(isOpen);
    setPrevData(initialData);
    setStage(initialData ? 2 : 1);
    setChangeNotification(null);
    setServerState({});
  }

  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    formState: { errors },
  } = useForm<PregnancyHistoryFormValues>({
    resolver: zodResolver(
      pregnancyHistorySchema,
    ) as unknown as Resolver<PregnancyHistoryFormValues>,
    defaultValues: {
      tahun: initialData ? String(initialData.tahun) : "",
      hasil: initialData?.hasil || "LAHIR_HIDUP",
      usiaKehamilanMinggu: initialData?.usiaKehamilanMinggu
        ? String(initialData.usiaKehamilanMinggu)
        : "",
      kembar: initialData ? initialData.kembar : false,
      beratLahirGram: initialData?.beratLahirGram
        ? String(initialData.beratLahirGram)
        : "",
      caraPersalinan: initialData?.caraPersalinan || undefined,
      penolong: initialData?.penolong || undefined,
      masalah: initialData?.masalah || "",
      tahunLahirPasien: patientTahunLahir,
    },
  });

  // Sinkronkan data form saat initialData berubah / modal dibuka
  useEffect(() => {
    if (isOpen) {
      reset({
        tahun: initialData ? String(initialData.tahun) : "",
        hasil: initialData?.hasil || "LAHIR_HIDUP",
        usiaKehamilanMinggu: initialData?.usiaKehamilanMinggu
          ? String(initialData.usiaKehamilanMinggu)
          : "",
        kembar: initialData ? initialData.kembar : false,
        beratLahirGram: initialData?.beratLahirGram
          ? String(initialData.beratLahirGram)
          : "",
        caraPersalinan: initialData?.caraPersalinan || undefined,
        penolong: initialData?.penolong || undefined,
        masalah: initialData?.masalah || "",
        tahunLahirPasien: patientTahunLahir,
      });
    }
  }, [isOpen, initialData, patientTahunLahir, reset]);

  const watchedHasil = useWatch({ control, name: "hasil" });
  const watchedUsia = useWatch({ control, name: "usiaKehamilanMinggu" });

  const isKeguguran = watchedHasil === "KEGUGURAN";
  const isLahirHidup = watchedHasil === "LAHIR_HIDUP";

  const usiaNum = watchedUsia ? parseInt(watchedUsia, 10) : 0;
  const showKeguguranWarning = isKeguguran && !isNaN(usiaNum) && usiaNum >= 20;

  if (!isOpen) return null;

  const handleSelectHasil = (newHasil: HasilKehamilan) => {
    setValue("hasil", newHasil);
    if (newHasil === "KEGUGURAN") {
      // Kosongkan isian yang tidak berlaku untuk keguguran
      setValue("kembar", false);
      setValue("beratLahirGram", "");
      setValue("caraPersalinan", undefined);
      setValue("penolong", undefined);
    } else if (newHasil === "LAHIR_MATI") {
      // Berat lahir opsional untuk lahir mati
    }
    setChangeNotification(null);
    setStage(2);
  };

  const onSubmit = (data: PregnancyHistoryFormValues) => {
    if (onSaveDraft) {
      const draftRecord: PregnancyHistoryRecordItem = {
        id: initialData?.id || crypto.randomUUID(),
        patientId,
        tahun: parseInt(data.tahun, 10),
        hasil: data.hasil,
        usiaKehamilanMinggu: data.usiaKehamilanMinggu
          ? parseInt(data.usiaKehamilanMinggu, 10)
          : null,
        kembar: Boolean(data.kembar),
        beratLahirGram:
          data.hasil !== "KEGUGURAN" && data.beratLahirGram
            ? parseInt(data.beratLahirGram, 10)
            : null,
        caraPersalinan:
          data.hasil !== "KEGUGURAN" && data.caraPersalinan
            ? data.caraPersalinan
            : null,
        penolong:
          data.hasil !== "KEGUGURAN" && data.penolong
            ? data.penolong
            : null,
        masalah: data.masalah || null,
      };
      onSaveDraft(draftRecord);
      onClose();
      return;
    }

    startTransition(async () => {
      const formData = new FormData();
      formData.set("tahun", data.tahun);
      formData.set("hasil", data.hasil);
      if (data.usiaKehamilanMinggu) {
        formData.set("usiaKehamilanMinggu", data.usiaKehamilanMinggu);
      }
      if (data.hasil !== "KEGUGURAN") {
        if ("kembar" in data && data.kembar) formData.set("kembar", "true");
        if ("beratLahirGram" in data && data.beratLahirGram) {
          formData.set("beratLahirGram", data.beratLahirGram);
        }
        if ("caraPersalinan" in data && data.caraPersalinan) {
          formData.set("caraPersalinan", data.caraPersalinan);
        }
        if ("penolong" in data && data.penolong) {
          formData.set("penolong", data.penolong);
        }
      }
      if (data.masalah) formData.set("masalah", data.masalah);

      let result: PregnancyHistoryActionState;
      if (isEdit && initialData) {
        result = await updatePregnancyHistoryAction(
          initialData.id,
          patientId,
          {},
          formData,
        );
      } else {
        result = await createPregnancyHistoryAction(patientId, {}, formData);
      }

      if (result.success && result.data) {
        if (onSuccess) {
          onSuccess(result.data);
        }
        onClose();
      } else if (result) {
        setServerState(result);
      }
    });
  };

  const clientErrors = Object.values(errors)
    .map((e) => e?.message)
    .filter(Boolean) as string[];
  const allErrors = [...(serverState.errors || []), ...clientErrors];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pregnancy-history-dialog-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-ink/50 backdrop-blur-xs"
    >
      <div className="w-full sm:max-w-lg bg-card rounded-t-2xl sm:rounded-2xl border border-line shadow-none overflow-hidden max-h-[90vh] flex flex-col animate-in fade-in zoom-in-95 duration-150">
        {/* Header Dialog */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-line bg-sunken/40">
          <div>
            <h2
              id="pregnancy-history-dialog-title"
              className="text-base sm:text-lg font-semibold text-ink"
            >
              {isEdit ? "Ubah Riwayat Kehamilan" : "Tambah Riwayat Kehamilan"}
            </h2>
            <p className="text-xs text-ink-2 mt-0.5">
              {stage === 1
                ? "Tahap 1 dari 2: Pilih hasil kehamilan"
                : "Tahap 2 dari 2: Rincian riwayat kehamilan"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="p-1.5 -mr-1 rounded-md text-ink-2 hover:text-ink hover:bg-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
          >
            <X size={18} aria-hidden />
          </button>
        </div>

        {/* ================= TAHAP 1: PILIH HASIL KEHAMILAN ================= */}
        {stage === 1 ? (
          <div className="overflow-y-auto p-5 space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-ink">
                Bagaimana hasil kehamilannya?
              </h3>
              <p className="text-xs text-ink-2 mt-0.5">
                Pilih salah satu hasil kehamilan di bawah ini untuk melanjutkan pengisian formulir.
              </p>
            </div>

            {changeNotification && (
              <div
                role="status"
                className="p-3 rounded-md bg-sunken border border-line text-xs text-ink-2 flex items-center gap-2"
              >
                <AlertCircle size={15} className="text-teal-700 shrink-0" aria-hidden />
                <span>{changeNotification}</span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 pt-1">
              {/* Pilihan 1: Lahir Hidup */}
              <button
                type="button"
                onClick={() => handleSelectHasil("LAHIR_HIDUP")}
                className="min-h-12 p-4 rounded-xl border border-line bg-card hover:bg-teal-50 hover:border-teal-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 transition-colors flex items-center gap-3.5 text-left group cursor-pointer"
              >
                <div className="w-10 h-10 rounded-full bg-teal-50 text-teal-700 border border-teal-700/20 flex items-center justify-center shrink-0 group-hover:bg-teal-700 group-hover:text-white transition-colors">
                  <Baby size={20} aria-hidden />
                </div>
                <div>
                  <p className="text-sm font-semibold text-ink group-hover:text-teal-800">
                    Lahir hidup
                  </p>
                  <p className="text-xs text-ink-2">
                    Bayi lahir selamat dan bernapas spontan (tunggal atau kembar)
                  </p>
                </div>
              </button>

              {/* Pilihan 2: Lahir Mati */}
              <button
                type="button"
                onClick={() => handleSelectHasil("LAHIR_MATI")}
                className="min-h-12 p-4 rounded-xl border border-line bg-card hover:bg-sunken hover:border-ink-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 transition-colors flex items-center gap-3.5 text-left group cursor-pointer"
              >
                <div className="w-10 h-10 rounded-full bg-sunken text-ink-2 border border-line flex items-center justify-center shrink-0 group-hover:bg-ink-2 group-hover:text-white transition-colors">
                  <HeartCrack size={20} aria-hidden />
                </div>
                <div>
                  <p className="text-sm font-semibold text-ink">
                    Lahir mati
                  </p>
                  <p className="text-xs text-ink-2">
                    Kelahiran mati (stillbirth) setelah usia kehamilan 20–28 minggu
                  </p>
                </div>
              </button>

              {/* Pilihan 3: Keguguran */}
              <button
                type="button"
                onClick={() => handleSelectHasil("KEGUGURAN")}
                className="min-h-12 p-4 rounded-xl border border-line bg-card hover:bg-danger-bg hover:border-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 transition-colors flex items-center gap-3.5 text-left group cursor-pointer"
              >
                <div className="w-10 h-10 rounded-full bg-danger-bg text-danger border border-danger/30 flex items-center justify-center shrink-0 group-hover:bg-danger group-hover:text-white transition-colors">
                  <AlertCircle size={20} aria-hidden />
                </div>
                <div>
                  <p className="text-sm font-semibold text-ink group-hover:text-danger">
                    Keguguran
                  </p>
                  <p className="text-xs text-ink-2">
                    Berhentinya kehamilan sebelum janin bertahan hidup (&lt; 20 minggu)
                  </p>
                </div>
              </button>
            </div>

            <div className="pt-3 border-t border-line flex justify-end">
              <Button type="button" variant="secondary" onClick={onClose}>
                Batal
              </Button>
            </div>
          </div>
        ) : (
          /* ================= TAHAP 2: RINCIAN ISIAN ================= */
          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="overflow-y-auto p-5 space-y-4 text-sm"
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
                onClick={() => {
                  setChangeNotification(
                    "Mengganti hasil kehamilan mengosongkan isian yang tidak berlaku untuk hasil baru.",
                  );
                  setStage(1);
                }}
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

                {/* Cara Persalinan (WAJIB untuk Lahir Hidup & Lahir Mati) */}
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="hist-caraPersalinan"
                    className="text-sm font-medium text-ink leading-tight"
                  >
                    Cara Persalinan <span className="text-danger">*</span>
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

                {/* Penolong Persalinan (WAJIB untuk Lahir Hidup & Lahir Mati) */}
                <div className="flex flex-col gap-1.5 pt-2 border-t border-line">
                  <label
                    htmlFor="hist-penolong"
                    className="text-sm font-medium text-ink leading-tight"
                  >
                    Penolong Persalinan / Tindakan <span className="text-danger">*</span>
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
            <div className="pt-3 border-t border-line flex items-center justify-end gap-3 sticky bottom-0 bg-card -mx-5 px-5 py-3">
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
        )}
      </div>
    </div>
  );
}
