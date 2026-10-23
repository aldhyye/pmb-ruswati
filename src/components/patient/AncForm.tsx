"use client";

import React, { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ancVisitSchema, type AncVisitInput } from "@/lib/validation/anc";
import { createAncVisitAction, type AncActionState } from "@/app/bidan/pasien/[id]/kunjungan/anc/actions";
import {
  hitungHplNaegele,
  hitungUsiaKehamilan,
  formatUsiaKehamilan,
  getTodayJakartaYmd,
} from "@/lib/pregnancy";
import { formatTanggal } from "@/lib/format";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { ValueTile } from "@/components/ui/ValueTile";
import {
  ArrowLeft,
  ArrowRight,
  HeartPulse,
  Sparkles,
  AlertCircle,
  WifiOff,
  RotateCcw,
  CheckCircle2,
  Calendar,
  Activity,
  Weight,
  Baby,
} from "lucide-react";

interface AncFormProps {
  patientId: string;
  patientNama: string;
  rmSeq: number;
  lastHpht?: string | null;
}

function subscribeOnline(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function getOnlineSnapshot() {
  return navigator.onLine;
}

function getServerOnlineSnapshot() {
  return true;
}

export function AncForm({
  patientId,
  patientNama,
  lastHpht,
}: AncFormProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const isOnline = React.useSyncExternalStore(
    subscribeOnline,
    getOnlineSnapshot,
    getServerOnlineSnapshot,
  );
  const [isPending, startTransition] = useTransition();
  const [serverState, setServerState] = useState<AncActionState>({});

  const draftKey = `pmb_anc_draft_${patientId}`;
  const [draftRestored, setDraftRestored] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      return !!localStorage.getItem(`pmb_anc_draft_${patientId}`);
    } catch {
      return false;
    }
  });

  const {
    register,
    handleSubmit,
    control,
    reset,
    trigger,
    formState: { errors },
  } = useForm<AncVisitInput>({
    resolver: zodResolver(ancVisitSchema),
    mode: "onBlur",
    defaultValues: {
      tanggalKunjungan: getTodayJakartaYmd(),
      sistolik: "",
      diastolik: "",
      beratBadanKg: "",
      tinggiFundusCm: "",
      djj: "",
      keluhan: "",
      hpht: lastHpht || "",
      tindakan: "",
      catatan: "",
    },
  });

  // Watch field untuk auto-calculate dan autosave
  const formValues = useWatch({ control });
  const hphtVal = useWatch({ control, name: "hpht" });
  const kunjunganVal = useWatch({ control, name: "tanggalKunjungan" });

  // Pulihkan data draf ke form saat komponen mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(draftKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        reset(parsed);
      }
    } catch {
      // Abaikan bila ada galat parsing
    }
  }, [draftKey, reset]);

  // Simpan draf otomatis ke localStorage per pasien
  useEffect(() => {
    try {
      localStorage.setItem(draftKey, JSON.stringify(formValues));
    } catch {
      // Abaikan kuota storage penuh
    }
  }, [formValues, draftKey]);

  // Hitung HPL dan Usia Kehamilan secara live
  const calculatedResults = React.useMemo(() => {
    if (!hphtVal || !kunjunganVal) return null;
    try {
      const hplDate = hitungHplNaegele(hphtVal);
      const usia = hitungUsiaKehamilan(hphtVal, kunjunganVal);
      return {
        hplDate,
        usia,
        hplText: formatTanggal(hplDate),
        usiaText: formatUsiaKehamilan(usia),
      };
    } catch {
      return null;
    }
  }, [hphtVal, kunjunganVal]);

  const handleNextStep1 = async () => {
    const valid = await trigger([
      "tanggalKunjungan",
      "sistolik",
      "diastolik",
      "beratBadanKg",
      "tinggiFundusCm",
      "djj",
      "keluhan",
    ]);
    if (valid) {
      setStep(2);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleNextStep2 = async () => {
    const valid = await trigger(["hpht"]);
    if (valid) {
      setStep(3);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleResetDraft = () => {
    localStorage.removeItem(draftKey);
    reset({
      tanggalKunjungan: getTodayJakartaYmd(),
      sistolik: "",
      diastolik: "",
      beratBadanKg: "",
      tinggiFundusCm: "",
      djj: "",
      keluhan: "",
      hpht: lastHpht || "",
      tindakan: "",
      catatan: "",
    });
    setDraftRestored(false);
    setStep(1);
  };

  const onSubmit = (data: AncVisitInput) => {
    if (!isOnline) return;

    startTransition(async () => {
      const formData = new FormData();
      formData.set("tanggalKunjungan", data.tanggalKunjungan);
      formData.set("sistolik", String(data.sistolik));
      formData.set("diastolik", String(data.diastolik));
      formData.set("beratBadanKg", String(data.beratBadanKg));
      if (data.tinggiFundusCm !== undefined && data.tinggiFundusCm !== null) {
        formData.set("tinggiFundusCm", String(data.tinggiFundusCm));
      }
      if (data.djj !== undefined && data.djj !== null) {
        formData.set("djj", String(data.djj));
      }
      if (data.keluhan) formData.set("keluhan", data.keluhan);
      formData.set("hpht", data.hpht);
      if (data.tindakan) formData.set("tindakan", data.tindakan);
      if (data.catatan) formData.set("catatan", data.catatan);

      const result = await createAncVisitAction(patientId, {}, formData);
      if (result) {
        setServerState(result);
      } else {
        // Berhasil disimpan: hapus draf
        localStorage.removeItem(draftKey);
      }
    });
  };

  // Ringkasan semua error
  const clientErrorList = Object.values(errors)
    .map((e) => e?.message)
    .filter(Boolean) as string[];
  const allErrors = [...(serverState.errors || []), ...clientErrorList];

  return (
    <div className="max-w-140 mx-auto space-y-6">
      {/* Tautan Kembali */}
      <div>
        <Link
          href={`/bidan/pasien/${patientId}/kunjungan/baru`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-2 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded p-1"
        >
          <ArrowLeft size={16} aria-hidden />
          <span>Batal & Kembali</span>
        </Link>
      </div>

      {/* Header Wizard & Indikator Langkah */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs font-medium text-ink-2">
          <span>Pasien: <strong className="text-ink">{patientNama}</strong></span>
          <span className="font-semibold text-teal-700 tabular-nums">
            Langkah {step} dari 3
          </span>
        </div>

        {/* Progress Bar 3 Langkah */}
        <div
          role="progressbar"
          aria-valuenow={step}
          aria-valuemin={1}
          aria-valuemax={3}
          aria-label={`Langkah ${step} dari 3`}
          className="grid grid-cols-3 gap-2"
        >
          <div
            className={`h-1.5 rounded-full transition-colors ${
              step >= 1 ? "bg-teal-700" : "bg-sunken"
            }`}
          />
          <div
            className={`h-1.5 rounded-full transition-colors ${
              step >= 2 ? "bg-teal-700" : "bg-sunken"
            }`}
          />
          <div
            className={`h-1.5 rounded-full transition-colors ${
              step === 3 ? "bg-teal-700" : "bg-sunken"
            }`}
          />
        </div>

        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-ink leading-tight">
            {step === 1 && "Pemeriksaan Fisik"}
            {step === 2 && "Data Kehamilan & HPL"}
            {step === 3 && "Tinjau & Simpan Kunjungan"}
          </h1>
          <p className="text-xs sm:text-sm text-ink-2 mt-0.5">
            {step === 1 && "Catat tanda vital ibu hamil dan hasil pemeriksaan fisik"}
            {step === 2 && "Tentukan HPHT untuk perhitungan otomatis usia gestasi dan HPL"}
            {step === 3 && "Periksa kelengkapan seluruh data sebelum disimpan ke rekam medis"}
          </p>
        </div>
      </div>

      {/* Banner Offline */}
      {!isOnline && (
        <div
          role="alert"
          className="p-3.5 rounded-md border border-warning/40 bg-warning-bg flex items-center gap-3 text-warning text-xs font-medium"
        >
          <WifiOff size={18} className="shrink-0" aria-hidden />
          <p>
            Tidak ada koneksi. Data yang kamu ketik tetap aman di perangkat ini.
          </p>
        </div>
      )}

      {/* Banner Draf Dipulihkan */}
      {draftRestored && (
        <div className="p-3 rounded-md border border-line bg-card flex items-center justify-between gap-3 text-xs text-ink-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={16} className="text-teal-700 shrink-0" aria-hidden />
            <span>Draf formulir sebelumnya dipulihkan secara otomatis.</span>
          </div>
          <button
            type="button"
            onClick={handleResetDraft}
            className="text-xs font-semibold text-danger hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw size={12} aria-hidden />
            <span>Reset draf</span>
          </button>
        </div>
      )}

      {/* Ringkasan Kesalahan di Puncak (role="alert") */}
      {allErrors.length > 0 && (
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
            {allErrors.map((err, idx) => (
              <li key={idx}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
        {/* ===================== LANGKAH 1 ===================== */}
        {step === 1 && (
          <div className="bg-card border border-line rounded-lg p-5 sm:p-6 space-y-5">
            {/* Tanggal Kunjungan */}
            <FormField
              id="anc-tanggalKunjungan"
              label="Tanggal Kunjungan"
              type="date"
              error={errors.tanggalKunjungan?.message}
              {...register("tanggalKunjungan")}
            />

            {/* Tekanan Darah: Sistolik & Diastolik */}
            <div className="grid grid-cols-2 gap-4">
              <FormField
                id="anc-sistolik"
                label="Sistolik (mmHg)"
                type="number"
                placeholder="120"
                error={errors.sistolik?.message}
                {...register("sistolik")}
              />
              <FormField
                id="anc-diastolik"
                label="Diastolik (mmHg)"
                type="number"
                placeholder="80"
                error={errors.diastolik?.message}
                {...register("diastolik")}
              />
            </div>

            {/* Berat Badan */}
            <FormField
              id="anc-beratBadanKg"
              label="Berat Badan (kg)"
              type="number"
              step="0.1"
              placeholder="Contoh: 56.5"
              error={errors.beratBadanKg?.message}
              {...register("beratBadanKg")}
            />

            {/* TFU & DJJ (Opsional) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                id="anc-tinggiFundusCm"
                label="Tinggi Fundus Uteri / TFU (cm, opsional)"
                type="number"
                step="0.5"
                placeholder="Contoh: 24"
                error={errors.tinggiFundusCm?.message}
                {...register("tinggiFundusCm")}
              />
              <FormField
                id="anc-djj"
                label="Denyut Jantung Janin / DJJ (bpm, opsional)"
                type="number"
                placeholder="Contoh: 140"
                error={errors.djj?.message}
                {...register("djj")}
              />
            </div>

            {/* Keluhan */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="anc-keluhan"
                className="text-sm font-medium text-ink leading-tight"
              >
                Keluhan Pasien (Opsional)
              </label>
              <textarea
                id="anc-keluhan"
                rows={3}
                placeholder="Contoh: Mual ringan di pagi hari, pusing"
                className="w-full px-3 py-2 text-sm text-ink bg-white border border-line rounded-sm placeholder:text-line-strong focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700 focus-visible:ring-offset-2 transition-colors"
                {...register("keluhan")}
              />
            </div>

            {/* Tombol Lanjut Langkah 1 */}
            <div className="pt-4 border-t border-line flex justify-end">
              <Button
                type="button"
                variant="primary"
                onClick={handleNextStep1}
                className="w-full sm:w-auto"
              >
                <span>Lanjut: Data Kehamilan</span>
                <ArrowRight size={16} aria-hidden />
              </Button>
            </div>
          </div>
        )}

        {/* ===================== LANGKAH 2 ===================== */}
        {step === 2 && (
          <div className="bg-card border border-line rounded-lg p-5 sm:p-6 space-y-6">
            <div>
              <FormField
                id="anc-hpht"
                label="Hari Pertama Haid Terakhir (HPHT)"
                type="date"
                error={errors.hpht?.message}
                {...register("hpht")}
              />
              {lastHpht && (
                <p className="text-xs text-ink-2 mt-1">
                  HPHT terisi otomatis dari pemeriksaan sebelumnya dan dapat Anda ubah bila perlu.
                </p>
              )}
            </div>

            {/* ResultPanel (Live Automatic Calculation) */}
            <div
              role="region"
              aria-live="polite"
              aria-label="Hasil perhitungan otomatis kehamilan"
              className="p-5 rounded-md border border-teal-700/30 bg-teal-50 space-y-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-teal-800">
                  <Sparkles size={18} aria-hidden />
                  <span className="text-xs font-semibold uppercase tracking-wider">
                    Hasil Kalkulasi Rumus Naegele
                  </span>
                </div>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-sm bg-white text-teal-700 border border-teal-700/20">
                  dihitung otomatis
                </span>
              </div>

              {calculatedResults ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div className="bg-white border border-line rounded-sm p-3.5">
                    <p className="text-xs font-medium text-ink-2">Usia Kehamilan</p>
                    <p className="text-xl font-bold text-teal-700 tabular-nums mt-0.5">
                      {calculatedResults.usiaText}
                    </p>
                    <p className="text-[11px] text-ink-2 mt-1">
                      Per {formatTanggal(kunjunganVal)}
                    </p>
                  </div>

                  <div className="bg-white border border-line rounded-sm p-3.5">
                    <p className="text-xs font-medium text-ink-2">Hari Perkiraan Lahir (HPL)</p>
                    <p className="text-lg font-bold text-ink tabular-nums mt-0.5">
                      {calculatedResults.hplText}
                    </p>
                    <p className="text-[11px] text-ink-2 mt-1">
                      Standar Naegele (+7 hari, -3/+9 bulan)
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-ink-2 italic">
                  Masukkan tanggal HPHT yang valid untuk melihat usia gestasi dan perkiraan lahir secara instan.
                </p>
              )}
            </div>

            {/* Tombol Navigasi Langkah 2 */}
            <div className="pt-4 border-t border-line flex items-center justify-between gap-3">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setStep(1)}
              >
                <ArrowLeft size={16} aria-hidden />
                <span>Sebelumnya</span>
              </Button>

              <Button
                type="button"
                variant="primary"
                onClick={handleNextStep2}
              >
                <span>Lanjut: Tinjau</span>
                <ArrowRight size={16} aria-hidden />
              </Button>
            </div>
          </div>
        )}

        {/* ===================== LANGKAH 3 ===================== */}
        {step === 3 && (
          <div className="bg-card border border-line rounded-lg p-5 sm:p-6 space-y-6">
            {/* Ringkasan Nilai Pemeriksaan (ValueTile) */}
            <div className="space-y-3">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-ink-2">
                Ringkasan Hasil Pemeriksaan
              </h2>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <ValueTile
                  label="Tekanan Darah"
                  value={`${formValues.sistolik}/${formValues.diastolik}`}
                  unit="mmHg"
                  icon={<Activity size={16} />}
                />
                <ValueTile
                  label="Berat Badan"
                  value={formValues.beratBadanKg}
                  unit="kg"
                  icon={<Weight size={16} />}
                />
                <ValueTile
                  label="Usia Kehamilan"
                  value={calculatedResults?.usia.minggu ?? "—"}
                  unit="minggu"
                  icon={<Baby size={16} />}
                  subtext={calculatedResults ? `${calculatedResults.usia.hari} hari` : undefined}
                />
                <ValueTile
                  label="TFU"
                  value={formValues.tinggiFundusCm || "—"}
                  unit={formValues.tinggiFundusCm ? "cm" : undefined}
                />
                <ValueTile
                  label="DJJ"
                  value={formValues.djj || "—"}
                  unit={formValues.djj ? "bpm" : undefined}
                  icon={<HeartPulse size={16} />}
                />
                <ValueTile
                  label="Tanggal Kunjungan"
                  value={formValues.tanggalKunjungan ? formatTanggal(formValues.tanggalKunjungan).split(" ")[0] : "—"}
                  unit={formValues.tanggalKunjungan ? formatTanggal(formValues.tanggalKunjungan).split(" ").slice(1).join(" ") : undefined}
                  icon={<Calendar size={16} />}
                />
              </div>

              {/* HPL Banner di Tinjauan */}
              {calculatedResults && (
                <div className="p-3.5 rounded-md bg-sunken border border-line flex items-center justify-between text-xs">
                  <span className="font-medium text-ink-2">Hari Perkiraan Lahir (HPL):</span>
                  <span className="font-bold text-teal-700 text-sm">
                    {calculatedResults.hplText}
                  </span>
                </div>
              )}
            </div>

            {/* Isian Tindakan & Catatan Bidan */}
            <div className="space-y-4 pt-4 border-t border-line">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="anc-tindakan"
                  className="text-sm font-medium text-ink leading-tight"
                >
                  Tindakan & Konseling (Opsional)
                </label>
                <textarea
                  id="anc-tindakan"
                  rows={2}
                  placeholder="Contoh: Pemberian vitamin penambah darah (Fe), edukasi gizi seimbang"
                  className="w-full px-3 py-2 text-sm text-ink bg-white border border-line rounded-sm placeholder:text-line-strong focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700 focus-visible:ring-offset-2 transition-colors"
                  {...register("tindakan")}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="anc-catatan"
                  className="text-sm font-medium text-ink leading-tight"
                >
                  Catatan Tambahan Bidan (Opsional)
                </label>
                <textarea
                  id="anc-catatan"
                  rows={2}
                  placeholder="Catatan khusus kondisi ibu atau anjuran kontrol kembali"
                  className="w-full px-3 py-2 text-sm text-ink bg-white border border-line rounded-sm placeholder:text-line-strong focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700 focus-visible:ring-offset-2 transition-colors"
                  {...register("catatan")}
                />
              </div>
            </div>

            {/* Tombol Navigasi Langkah 3 / Simpan */}
            <div className="pt-4 border-t border-line flex items-center justify-between gap-3">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setStep(2)}
                disabled={isPending}
              >
                <ArrowLeft size={16} aria-hidden />
                <span>Sebelumnya</span>
              </Button>

              <Button
                id="simpan-anc-btn"
                type="submit"
                variant="primary"
                disabled={!isOnline || isPending}
                aria-busy={isPending}
              >
                {!isOnline
                  ? "Simpan saat online"
                  : isPending
                  ? "Menyimpan pemeriksaan…"
                  : "Simpan Kunjungan ANC"}
              </Button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
