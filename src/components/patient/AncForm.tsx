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
import { hitungImt, kategoriImt, isRisikoKek } from "@/lib/anthropometry";
import {
  STATUS_TD_OPTIONS,
  STATUS_TD_LIST,
  formatStatusTd,
  type StatusTdCode,
} from "@/lib/td";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { ValueTile } from "@/components/ui/ValueTile";
import {
  ArrowLeft,
  ArrowRight,
  HeartPulse,
  AlertCircle,
  AlertTriangle,
  WifiOff,
  RotateCcw,
  CheckCircle2,
  Calendar,
  Activity,
  Weight,
  Baby,
  Plus,
} from "lucide-react";
import { PregnancyHistoryDialog } from "@/components/patient/PregnancyHistoryDialog";
import { formatHasilKehamilan } from "@/lib/pregnancy-history-utils";
import type { PregnancyHistoryRecordItem } from "@/app/bidan/pasien/[id]/riwayat-kehamilan/actions";
import { hitungGpa } from "@/lib/gpa";
import { GpaBadge } from "@/components/patient/GpaBadge";

interface AncFormProps {
  patientId: string;
  patientNama: string;
  rmSeq: number;
  patientTahunLahir?: number;
  lastHpht?: string | null;
  lastTb?: number | null;
  lastStatusTd?: StatusTdCode | string | null;
  initialPregnancyHistories?: PregnancyHistoryRecordItem[];
  isFirstAnc?: boolean;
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
  patientTahunLahir,
  lastHpht,
  lastTb,
  lastStatusTd,
  initialPregnancyHistories = [],
  isFirstAnc = false,
}: AncFormProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const isOnline = React.useSyncExternalStore(
    subscribeOnline,
    getOnlineSnapshot,
    getServerOnlineSnapshot,
  );
  const [isPending, startTransition] = useTransition();
  const [serverState, setServerState] = useState<AncActionState>({});

  const DRAFT_VERSION = 3;
  const draftKey = `pmb_anc_draft_${patientId}`;

  const savedHistories = initialPregnancyHistories;
  const [draftHistories, setDraftHistories] = useState<
    PregnancyHistoryRecordItem[]
  >(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = localStorage.getItem(`pmb_anc_draft_${patientId}`);
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      if (
        parsed?.version === DRAFT_VERSION &&
        Array.isArray(parsed?.draftHistories)
      ) {
        return parsed.draftHistories;
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [riwayatPilihan, setRiwayatPilihan] = useState<
    "" | "PERTAMA" | "ADA_RIWAYAT"
  >(() => {
    if (savedHistories.length > 0) return "ADA_RIWAYAT";
    if (typeof window === "undefined") return "";
    try {
      const saved = localStorage.getItem(`pmb_anc_draft_${patientId}`);
      if (!saved) return "";
      const parsed = JSON.parse(saved);
      if (parsed?.version === DRAFT_VERSION && parsed?.riwayatPilihan) {
        return parsed.riwayatPilihan;
      }
    } catch {
      // ignore
    }
    return "";
  });
  const [riwayatError, setRiwayatError] = useState<string | null>(null);

  const [isHistoryDialogOpen, setIsHistoryDialogOpen] = useState(false);

  // Status GPA:
  // Pada ANC pertama, dihitung dari entri draf (+ riwayat tersimpan), ditambah satu untuk kehamilan yang sedang diperiksa.
  // Bila "PERTAMA", past entries = 0, gpa = G1 P0 A0.
  const activeHistories = isFirstAnc
    ? riwayatPilihan === "PERTAMA"
      ? []
      : [...savedHistories, ...draftHistories]
    : savedHistories;
  const gpaResult = hitungGpa(activeHistories, true);

  const [draftRestored, setDraftRestored] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      const saved = localStorage.getItem(`pmb_anc_draft_${patientId}`);
      if (!saved) return false;
      const parsed = JSON.parse(saved);
      return parsed?.version === DRAFT_VERSION && !!parsed?.formValues;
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
      tinggiBadanCm: lastTb ? String(lastTb) : "",
      lilaCm: "",
      statusTd: (lastStatusTd as StatusTdCode) || undefined,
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

  // Hitung IMT dan Risiko KEK secara live
  const liveImt = hitungImt(formValues.beratBadanKg, formValues.tinggiBadanCm);
  const liveKategori = liveImt !== null ? kategoriImt(liveImt) : null;
  const liveRisikoKek = isRisikoKek(formValues.lilaCm);
  const selectedTdInfo = formValues.statusTd
    ? STATUS_TD_LIST[formValues.statusTd as StatusTdCode]
    : null;

  // Pulihkan data draf ke form saat komponen mount dengan pengecekan nomor versi
  useEffect(() => {
    try {
      const saved = localStorage.getItem(draftKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (
          parsed &&
          typeof parsed === "object" &&
          parsed.version === DRAFT_VERSION &&
          parsed.formValues
        ) {
          reset(parsed.formValues);
        } else {
          // Versi lama atau struktur tidak cocok: buang dengan aman tanpa error
          localStorage.removeItem(draftKey);
        }
      }
    } catch {
      // Abaikan bila ada galat parsing dan buang draf yang rusak
      localStorage.removeItem(draftKey);
    }
  }, [draftKey, reset]);

  // Simpan draf otomatis berversi ke localStorage per pasien
  useEffect(() => {
    try {
      localStorage.setItem(
        draftKey,
        JSON.stringify({
          version: DRAFT_VERSION,
          formValues,
          riwayatPilihan,
          draftHistories,
        }),
      );
    } catch {
      // Abaikan kuota storage penuh
    }
  }, [formValues, draftKey, riwayatPilihan, draftHistories]);

  // Validasi ulang HPHT otomatis saat tanggal kunjungan diubah
  useEffect(() => {
    if (kunjunganVal && hphtVal) {
      trigger("hpht");
    }
  }, [kunjunganVal, hphtVal, trigger]);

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

  // Debounce 800ms untuk pembaca layar (aria-live="polite") dan kartu hasil otomatis
  const [debouncedResults, setDebouncedResults] = useState<{
    calculatedResults: typeof calculatedResults;
    liveImt: number | null;
    liveKategori: string | null;
    liveRisikoKek: boolean;
  }>({
    calculatedResults: null,
    liveImt: null,
    liveKategori: null,
    liveRisikoKek: false,
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedResults({
        calculatedResults,
        liveImt,
        liveKategori,
        liveRisikoKek,
      });
    }, 800);
    return () => clearTimeout(timer);
  }, [calculatedResults, liveImt, liveKategori, liveRisikoKek]);

  const handleNextStep1 = async () => {
    const valid = await trigger([
      "tanggalKunjungan",
      "hpht",
      "sistolik",
      "diastolik",
      "beratBadanKg",
      "tinggiBadanCm",
      "lilaCm",
      "keluhan",
    ]);
    if (valid) {
      setStep(2);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleNextStep2 = async () => {
    const valid = await trigger(["tinggiFundusCm", "djj", "statusTd"]);
    if (!valid) return;

    if (isFirstAnc) {
      if (!riwayatPilihan) {
        setRiwayatError(
          "Pilih apakah pasien memiliki riwayat kehamilan sebelumnya atau merupakan kehamilan pertama.",
        );
        return;
      }
      if (riwayatPilihan === "ADA_RIWAYAT" && activeHistories.length === 0) {
        setRiwayatError(
          "Tambahkan minimal satu riwayat kehamilan sebelumnya atau pilih kehamilan pertama.",
        );
        return;
      }
    }

    setRiwayatError(null);
    setStep(3);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleResetDraft = () => {
    localStorage.removeItem(draftKey);
    reset({
      tanggalKunjungan: getTodayJakartaYmd(),
      sistolik: "",
      diastolik: "",
      beratBadanKg: "",
      tinggiBadanCm: lastTb ? String(lastTb) : "",
      lilaCm: "",
      statusTd: (lastStatusTd as StatusTdCode) || undefined,
      tinggiFundusCm: "",
      djj: "",
      keluhan: "",
      hpht: lastHpht || "",
      tindakan: "",
      catatan: "",
    });
    setDraftHistories([]);
    setRiwayatPilihan(savedHistories.length > 0 ? "ADA_RIWAYAT" : "");
    setRiwayatError(null);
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
      formData.set("tinggiBadanCm", String(data.tinggiBadanCm));
      if (data.lilaCm) formData.set("lilaCm", String(data.lilaCm));
      if (data.statusTd) formData.set("statusTd", String(data.statusTd));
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

      if (isFirstAnc) {
        formData.set("riwayatPilihan", riwayatPilihan);
        if (draftHistories.length > 0) {
          formData.set("draftHistories", JSON.stringify(draftHistories));
        }
      }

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
            {step === 2 && "Kehamilan"}
            {step === 3 && "Tinjau"}
          </h1>
          <p className="text-xs sm:text-sm text-ink-2 mt-0.5">
            {step === 1 && "Catat tanggal kunjungan, HPHT, tanda vital, dan hasil pemeriksaan fisik"}
            {step === 2 && "Catat pemeriksaan kandungan, imunisasi Td, dan riwayat kehamilan"}
            {step === 3 && "Ikhtisar kunjungan dan riwayat sebelum disimpan ke rekam medis"}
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

            {/* HPHT tepat di bawah tanggal kunjungan */}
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

            {/* Pengukuran Antropometri: Berat Badan, Tinggi Badan, LILA */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <FormField
                id="anc-beratBadanKg"
                label="Berat Badan (kg)"
                type="number"
                step="0.1"
                placeholder="Contoh: 56.5"
                error={errors.beratBadanKg?.message}
                {...register("beratBadanKg")}
              />
              <FormField
                id="anc-tinggiBadanCm"
                label="Tinggi Badan (cm)"
                type="number"
                step="0.1"
                placeholder="Contoh: 158"
                error={errors.tinggiBadanCm?.message}
                {...register("tinggiBadanCm")}
              />
              <FormField
                id="anc-lilaCm"
                label="LILA (cm, opsional)"
                type="number"
                step="0.1"
                placeholder="Contoh: 24.5"
                error={errors.lilaCm?.message}
                {...register("lilaCm")}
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

            {/* SATU Kartu Hasil Otomatis di akhir Langkah 1 */}
            {debouncedResults.calculatedResults || (debouncedResults.liveImt !== null && debouncedResults.liveKategori !== null) || debouncedResults.liveRisikoKek ? (
              <div
                role="region"
                aria-live="polite"
                aria-label="Hasil otomatis pemeriksaan fisik dan kehamilan"
                className="p-4 rounded-xl border border-line bg-sunken space-y-3"
              >
                <div className="flex items-center justify-between border-b border-line pb-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-ink">
                    Hasil Otomatis
                  </h3>
                  <span className="text-[11px] text-ink-2">Dihitung otomatis</span>
                </div>

                <div className="space-y-2.5 text-xs">
                  {/* Usia Kehamilan */}
                  {debouncedResults.calculatedResults && (
                    <div className="flex items-center justify-between">
                      <span className="text-ink-2">Usia kehamilan</span>
                      <span className="font-semibold text-teal-700 tabular-nums">
                        {debouncedResults.calculatedResults.usiaText}
                      </span>
                    </div>
                  )}

                  {/* HPL */}
                  {debouncedResults.calculatedResults && (
                    <div className="flex items-center justify-between border-t border-line/60 pt-2">
                      <span className="text-ink-2">Hari Perkiraan Lahir (HPL)</span>
                      <span className="font-semibold text-ink tabular-nums">
                        {debouncedResults.calculatedResults.hplText}
                      </span>
                    </div>
                  )}

                  {/* IMT & Kategori */}
                  {debouncedResults.liveImt !== null && debouncedResults.liveKategori !== null && (
                    <div className="flex items-center justify-between border-t border-line/60 pt-2">
                      <div>
                        <span className="text-ink-2">Indeks Massa Tubuh (IMT)</span>
                        <p className="text-[10px] text-ink-2">Kategori saat kunjungan</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-ink tabular-nums">
                          {debouncedResults.liveImt.toString().replace(".", ",")} kg/m²
                        </span>
                        <Badge
                          variant={debouncedResults.liveKategori === "Normal" ? "success" : "warning"}
                          icon={
                            debouncedResults.liveKategori === "Normal" ? (
                              <CheckCircle2 size={12} />
                            ) : (
                              <AlertCircle size={12} />
                            )
                          }
                        >
                          {debouncedResults.liveKategori}
                        </Badge>
                      </div>
                    </div>
                  )}

                  {/* Diagnosis Risiko KEK (HANYA bila LILA < 23,5) */}
                  {debouncedResults.liveRisikoKek && (
                    <div className="flex items-center justify-between border-t border-line/60 pt-2 text-warning">
                      <span className="font-medium">Diagnosis</span>
                      <Badge variant="warning" icon={<AlertTriangle size={12} />}>
                        Risiko KEK (LILA &lt; 23,5 cm)
                      </Badge>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-xs text-ink-2 py-1">
                Hasil otomatis akan muncul setelah HPHT dan pemeriksaan diisi.
              </p>
            )}

            {/* Tombol Aksi Langkah 1: menempel di bawah layar pada HP */}
            <div className="sticky bottom-0 bg-card border-t border-line -mx-5 -mb-5 sm:static sm:mx-0 sm:mb-0 sm:border-0 p-4 sm:p-0 sm:pt-4 sm:border-t sm:border-line flex items-center justify-between z-10">
              <Link
                href={`/bidan/pasien/${patientId}/kunjungan/baru`}
                className="inline-flex items-center justify-center min-h-12 px-4 py-2.5 text-xs font-semibold text-ink-2 hover:text-ink hover:bg-sunken rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
              >
                <ArrowLeft size={16} className="mr-1.5" aria-hidden />
                <span>Kembali</span>
              </Link>

              <Button
                type="button"
                variant="primary"
                onClick={handleNextStep1}
                className="min-h-12 w-auto"
              >
                <span>Lanjut: Kehamilan</span>
                <ArrowRight size={16} aria-hidden />
              </Button>
            </div>
          </div>
        )}

        {/* ===================== LANGKAH 2 ===================== */}
        {step === 2 && (
          <div className="bg-card border border-line rounded-lg p-5 sm:p-6 space-y-6">
            {/* TFU & DJJ */}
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

            {/* Status Imunisasi Td */}
            <div className="flex flex-col gap-1.5 pt-2 border-t border-line">
              <label
                htmlFor="anc-statusTd"
                className="text-sm font-medium text-ink leading-tight"
              >
                Status Imunisasi Td (Tetanus difteri)
              </label>
              <select
                id="anc-statusTd"
                aria-invalid={!!errors.statusTd}
                className="w-full min-h-12 px-3 py-2 text-sm text-ink bg-white border border-line rounded-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700 focus-visible:ring-offset-2 transition-colors cursor-pointer"
                {...register("statusTd")}
              >
                <option value="">Pilih status imunisasi Td (opsional)</option>
                {STATUS_TD_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              {errors.statusTd && (
                <p className="text-xs text-danger leading-tight">
                  {errors.statusTd.message}
                </p>
              )}

              {/* Keterangan perlindungan dan selang dosis berikutnya sesuai pilihan */}
              {selectedTdInfo && (
                <div className="p-3.5 rounded-sm bg-sunken border border-line text-xs space-y-1 mt-1">
                  {selectedTdInfo.code === "BELUM" || selectedTdInfo.code === "TIDAK_TAHU" ? (
                    <p className="text-ink-2">Belum ada data perlindungan Td.</p>
                  ) : (
                    <>
                      {selectedTdInfo.lamaPerlindungan && (
                        <p className="text-ink">
                          <span className="font-semibold">Masa Perlindungan:</span>{" "}
                          {selectedTdInfo.lamaPerlindungan}
                        </p>
                      )}
                      {selectedTdInfo.selangMinimal && (
                        <p className="text-ink-2">
                          <span className="font-semibold text-ink">Selang Minimal ke Dosis Ini:</span>{" "}
                          {selectedTdInfo.selangMinimal}
                        </p>
                      )}
                      {selectedTdInfo.keterangan && (
                        <p className="text-ink-2 italic mt-0.5">
                          {selectedTdInfo.keterangan}
                        </p>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>

            {/* ================= Bagian Riwayat Kehamilan ================= */}
            {isFirstAnc ? (
              /* ANC Pertama: Bagian WAJIB dengan dua pilihan */
              <div className="p-4 sm:p-5 rounded-md border border-line bg-card space-y-4 pt-3">
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-ink">
                      Riwayat Kehamilan Sebelumnya <span className="text-danger">*</span>
                    </h3>
                    {riwayatPilihan === "ADA_RIWAYAT" && (
                      <GpaBadge gpa={gpaResult} />
                    )}
                  </div>
                  <p className="text-xs text-ink-2 mt-0.5">
                    Tentukan apakah kehamilan ini merupakan kehamilan pertama atau pernah hamil sebelumnya.
                  </p>
                </div>

                {/* Dua Pilihan Radio */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label
                    className={`flex items-start gap-3 p-3.5 rounded-md border cursor-pointer transition-colors ${
                      riwayatPilihan === "PERTAMA"
                        ? "border-teal-700 bg-teal-50"
                        : "border-line bg-card hover:bg-sunken/40"
                    } ${savedHistories.length > 0 ? "opacity-60 cursor-not-allowed" : ""}`}
                  >
                    <input
                      type="radio"
                      name="riwayatPilihan"
                      value="PERTAMA"
                      checked={riwayatPilihan === "PERTAMA"}
                      disabled={savedHistories.length > 0}
                      onChange={() => {
                        setRiwayatPilihan("PERTAMA");
                        setRiwayatError(null);
                      }}
                      className="mt-0.5 w-4 h-4 text-teal-700 border-line focus:ring-teal-700"
                    />
                    <div>
                      <p className="text-xs font-semibold text-ink">
                        Kehamilan pertama (tidak ada riwayat sebelumnya)
                      </p>
                      <p className="text-[11px] text-ink-2 mt-0.5">
                        {savedHistories.length > 0
                          ? "Dinonaktifkan karena pasien sudah memiliki riwayat tersimpan"
                          : "Pasien belum pernah melahirkan atau keguguran (G1 P0 A0)"}
                      </p>
                    </div>
                  </label>

                  <label
                    className={`flex items-start gap-3 p-3.5 rounded-md border cursor-pointer transition-colors ${
                      riwayatPilihan === "ADA_RIWAYAT"
                        ? "border-teal-700 bg-teal-50"
                        : "border-line bg-card hover:bg-sunken/40"
                    }`}
                  >
                    <input
                      type="radio"
                      name="riwayatPilihan"
                      value="ADA_RIWAYAT"
                      checked={riwayatPilihan === "ADA_RIWAYAT"}
                      onChange={() => {
                        setRiwayatPilihan("ADA_RIWAYAT");
                        setRiwayatError(null);
                      }}
                      className="mt-0.5 w-4 h-4 text-teal-700 border-line focus:ring-teal-700"
                    />
                    <div>
                      <p className="text-xs font-semibold text-ink">
                        Ada riwayat kehamilan sebelumnya
                      </p>
                      <p className="text-[11px] text-ink-2 mt-0.5">
                        Pernah melahirkan (hidup/mati) atau mengalami keguguran
                      </p>
                    </div>
                  </label>
                </div>

                {/* Tampilan jika memilih Ada Riwayat */}
                {riwayatPilihan === "ADA_RIWAYAT" && (
                  <div className="space-y-3 pt-3 border-t border-line">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs font-semibold text-ink">
                          Daftar Riwayat ({activeHistories.length})
                        </p>
                        <p className="text-[11px] text-ink-2">
                          Status obstetri saat ini: <strong className="text-ink">{gpaResult.formatted}</strong> (dihitung dari entri + kehamilan saat ini)
                        </p>
                      </div>

                      <Button
                        id="anc-tambah-riwayat-draf-btn"
                        type="button"
                        variant="secondary"
                        onClick={() => {
                          setIsHistoryDialogOpen(true);
                        }}
                        className="text-xs"
                      >
                        <Plus size={14} aria-hidden />
                        <span>Tambah riwayat</span>
                      </Button>
                    </div>

                    {activeHistories.length === 0 ? (
                      <div className="p-3 rounded-md bg-sunken/60 border border-dashed border-line text-xs text-ink-2 text-center">
                        Belum ada entri riwayat. Klik tombol <strong className="text-ink">Tambah riwayat</strong> untuk mencatat kehamilan lampau.
                      </div>
                    ) : (
                      <div className="divide-y divide-line border border-line rounded-md bg-white text-xs overflow-hidden">
                        {/* Entri Tersimpan Sebelumnya (Baca-Saja) */}
                        {savedHistories.map((h) => (
                          <div
                            key={h.id}
                            className="p-3 flex items-center justify-between gap-2 bg-sunken/20"
                          >
                            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                              <span className="font-bold text-ink tabular-nums">
                                {h.tahun}
                              </span>
                              <span className="text-ink-2">•</span>
                              <span className="font-medium text-ink">
                                {formatHasilKehamilan(h.hasil)}
                              </span>
                              {h.usiaKehamilanMinggu && (
                                <span className="text-ink-2">
                                  ({h.usiaKehamilanMinggu} mg)
                                </span>
                              )}
                              {h.kembar && (
                                <span className="text-teal-700 font-medium">
                                  (Kembar)
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] px-2 py-0.5 rounded bg-sunken text-ink-2 border border-line">
                              Tersimpan (profil)
                            </span>
                          </div>
                        ))}

                        {/* Entri Draf Baru (Bisa Dihapus) */}
                        {draftHistories.map((h) => (
                          <div
                            key={h.id}
                            className="p-3 flex items-center justify-between gap-2"
                          >
                            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                              <span className="font-bold text-ink tabular-nums">
                                {h.tahun}
                              </span>
                              <span className="text-ink-2">•</span>
                              <span className="font-medium text-ink">
                                {formatHasilKehamilan(h.hasil)}
                              </span>
                              {h.usiaKehamilanMinggu && (
                                <span className="text-ink-2">
                                  ({h.usiaKehamilanMinggu} mg)
                                </span>
                              )}
                              {h.kembar && (
                                <span className="text-teal-700 font-medium">
                                  (Kembar)
                                </span>
                              )}
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-teal-50 text-teal-700 font-medium border border-teal-700/20">
                                Draf baru
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                setDraftHistories((prev) =>
                                  prev.filter((d) => d.id !== h.id),
                                );
                              }}
                              className="text-xs text-danger hover:underline font-medium p-1 cursor-pointer"
                            >
                              Hapus
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Pesan Kesalahan Bagian Riwayat */}
                {riwayatError && (
                  <div
                    role="alert"
                    className="p-3 rounded-md border border-danger/40 bg-danger-bg text-danger text-xs flex items-center gap-2"
                  >
                    <AlertCircle size={15} className="shrink-0" aria-hidden />
                    <span>{riwayatError}</span>
                  </div>
                )}
              </div>
            ) : (
              /* ANC Kedua dan Seterusnya: Ringkasan Baca-Saja */
              <div className="p-4 sm:p-5 rounded-md border border-line bg-card space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-ink">
                      Riwayat kehamilan sebelumnya: {gpaResult.formatted}
                    </h3>
                    <GpaBadge gpa={gpaResult} />
                  </div>
                </div>

                {savedHistories.length === 0 ? (
                  <p className="text-xs text-ink-2 italic">
                    Tidak ada catatan riwayat kehamilan sebelumnya.
                  </p>
                ) : (
                  <ul className="divide-y divide-line border border-line rounded-md bg-white text-xs">
                    {savedHistories.map((h) => (
                      <li
                        key={h.id}
                        className="p-2.5 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-ink tabular-nums">
                            {h.tahun}:
                          </span>
                          <span className="text-ink">
                            {formatHasilKehamilan(h.hasil)}
                          </span>
                          {h.usiaKehamilanMinggu && (
                            <span className="text-ink-2">
                              ({h.usiaKehamilanMinggu} minggu)
                            </span>
                          )}
                          {h.kembar && (
                            <span className="text-teal-700 font-medium">
                              (Kembar)
                            </span>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="pt-2">
                  <a
                    href={`/bidan/pasien/${patientId}?tab=kehamilan`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-800 underline underline-offset-2"
                  >
                    <span>Ubah riwayat lewat tab Riwayat kehamilan di profil pasien</span>
                    <span className="text-[11px] text-ink-2 no-underline">
                      (buka di tab baru)
                    </span>
                  </a>
                </div>
              </div>
            )}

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
                  value={formValues.beratBadanKg || "—"}
                  unit={formValues.beratBadanKg ? "kg" : undefined}
                  icon={<Weight size={16} />}
                />
                <ValueTile
                  label="Tinggi Badan"
                  value={formValues.tinggiBadanCm || "—"}
                  unit={formValues.tinggiBadanCm ? "cm" : undefined}
                />
                <ValueTile
                  label="IMT"
                  value={liveImt !== null ? liveImt.toString().replace(".", ",") : "—"}
                  unit={liveImt !== null ? "kg/m²" : undefined}
                  subtext={liveKategori ? `Kategori: ${liveKategori}` : undefined}
                />
                <ValueTile
                  label="LILA"
                  value={formValues.lilaCm || "—"}
                  unit={formValues.lilaCm ? "cm" : undefined}
                />
                <ValueTile
                  label="Status Td"
                  value={formatStatusTd(formValues.statusTd)}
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
                <ValueTile
                  label="Riwayat Kehamilan"
                  value={
                    isFirstAnc && riwayatPilihan === "PERTAMA"
                      ? "G1 P0 A0"
                      : gpaResult.formatted
                  }
                  subtext={
                    isFirstAnc && riwayatPilihan === "PERTAMA"
                      ? "Kehamilan pertama"
                      : `${activeHistories.length} riwayat lampau`
                  }
                />
              </div>

              {/* Diagnosis Risiko KEK bila LILA < 23.5 */}
              {liveRisikoKek && (
                <div className="flex items-center gap-2 p-3 rounded-md border border-warning/40 bg-warning-bg text-warning text-xs font-semibold">
                  <AlertTriangle size={16} aria-hidden />
                  <span>Diagnosis: Risiko KEK (Lingkar Lengan Atas &lt; 23,5 cm)</span>
                </div>
              )}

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

      {/* Modal Dialog Tambah Riwayat Kehamilan (Draft mode) */}
      <PregnancyHistoryDialog
        isOpen={isHistoryDialogOpen}
        onClose={() => setIsHistoryDialogOpen(false)}
        patientId={patientId}
        patientTahunLahir={patientTahunLahir}
        onSaveDraft={(newDraft) => {
          setDraftHistories((prev) =>
            [...prev, newDraft].sort((a, b) => a.tahun - b.tahun),
          );
          setRiwayatError(null);
        }}
      />
    </div>
  );
}

