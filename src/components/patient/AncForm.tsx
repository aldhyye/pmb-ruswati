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
  formatStatusTd,
  getStatusTdKeterangan,
  type StatusTdCode,
} from "@/lib/td";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { ValueTile } from "@/components/ui/ValueTile";
import {
  ArrowLeft,
  ArrowRight,
  AlertCircle,
  AlertTriangle,
  WifiOff,
  RotateCcw,
  CheckCircle2,
  Calendar,
  Baby,
  Plus,
} from "lucide-react";
import { PregnancyHistoryDialog } from "@/components/patient/PregnancyHistoryDialog";
import { formatHasilKehamilan } from "@/lib/pregnancy-history-utils";
import type { PregnancyHistoryRecordItem } from "@/app/bidan/pasien/[id]/riwayat-kehamilan/actions";
import { hitungGpa } from "@/lib/gpa";
import { GpaBadge } from "@/components/patient/GpaBadge";

function formatRiwayatRingkas(h: PregnancyHistoryRecordItem): string {
  const parts: string[] = [String(h.tahun)];
  parts.push(formatHasilKehamilan(h.hasil));
  if (h.caraPersalinan) {
    parts.push(h.caraPersalinan === "NORMAL" ? "Normal" : "Sesar");
  }
  if (h.beratLahirGram) {
    parts.push(`${h.beratLahirGram.toLocaleString("id-ID")} g`);
  }
  if (h.usiaKehamilanMinggu && h.hasil === "KEGUGURAN") {
    parts.push(`${h.usiaKehamilanMinggu} mg`);
  }
  if (h.kembar) {
    parts.push("Kembar");
  }
  return parts.join(" · ");
}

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

  const [savedHistories, setSavedHistories] = useState<PregnancyHistoryRecordItem[]>(
    initialPregnancyHistories || [],
  );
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
  const [editingHistory, setEditingHistory] = useState<PregnancyHistoryRecordItem | null>(null);
  const [showSubsequentHistoryList, setShowSubsequentHistoryList] = useState(false);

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

  const initialStatusTd =
    lastStatusTd && lastStatusTd !== "TIDAK_TAHU"
      ? (lastStatusTd as StatusTdCode)
      : undefined;

  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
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
      statusTd: initialStatusTd,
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
      statusTd: initialStatusTd,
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

              {/* TFU & DJJ berdampingan dua kolom (di HP tetap dua kolom bila muat, selain itu bertumpuk) */}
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

              {/* SegmentedControl enam pilihan T0, T1, T2, T3, T4, T5 (grid 3x2 di HP, satu baris di desktop; target sentuh 48px) */}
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
            <div className="pt-8 border-t border-line space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-ink">
                    Riwayat kehamilan
                  </h2>
                  <p className="text-xs text-ink-2 mt-0.5">
                    {isFirstAnc
                      ? "Wajib ditentukan pada kunjungan ANC pertama pasien."
                      : "Ringkasan riwayat obstetri pasien."}
                  </p>
                </div>
                <GpaBadge gpa={gpaResult} />
              </div>

              {isFirstAnc ? (
                /* ANC pertama = bagian wajib dengan dua pilihan berbentuk kartu pilihan (radio besar) */
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label
                      className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer min-h-12 transition-colors ${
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
                        <p className="text-sm font-semibold text-ink leading-snug">
                          Kehamilan pertama
                        </p>
                        <p className="text-xs text-ink-2 mt-0.5">
                          {savedHistories.length > 0
                            ? "Dinonaktifkan karena pasien sudah memiliki riwayat tersimpan"
                            : "Pasien belum pernah melahirkan atau keguguran (G1 P0 A0)"}
                        </p>
                      </div>
                    </label>

                    <label
                      className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer min-h-12 transition-colors ${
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
                        <p className="text-sm font-semibold text-ink leading-snug">
                          Ada riwayat kehamilan sebelumnya
                        </p>
                        <p className="text-xs text-ink-2 mt-0.5">
                          Pernah melahirkan (hidup/mati) atau mengalami keguguran
                        </p>
                      </div>
                    </label>
                  </div>

                  {/* Bila "Ada riwayat": daftar entri berupa baris ringkas satu baris dengan tombol Ubah dan Hapus */}
                  {riwayatPilihan === "ADA_RIWAYAT" && (
                    <div className="space-y-3 pt-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-ink">
                          Daftar entri riwayat ({activeHistories.length})
                        </span>
                        <Button
                          id="anc-tambah-riwayat-draf-btn"
                          type="button"
                          variant="secondary"
                          onClick={() => {
                            setEditingHistory(null);
                            setIsHistoryDialogOpen(true);
                          }}
                          className="min-h-12 text-xs"
                        >
                          <Plus size={14} aria-hidden />
                          <span>Tambah riwayat</span>
                        </Button>
                      </div>

                      {activeHistories.length === 0 ? (
                        <div className="p-3.5 rounded-lg bg-sunken border border-dashed border-line text-xs text-ink-2 text-center">
                          Belum ada entri riwayat. Klik tombol <strong className="text-ink">Tambah riwayat</strong> untuk mencatat kehamilan lampau.
                        </div>
                      ) : (
                        <div className="divide-y divide-line border border-line rounded-lg bg-card text-xs overflow-hidden">
                          {/* Entri Tersimpan di profil pasien (Ubah ada, Hapus hanya untuk entri draf yang belum tersimpan) */}
                          {savedHistories.map((h) => (
                            <div
                              key={h.id}
                              className="p-3 flex items-center justify-between gap-3 bg-sunken/20"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="text-ink font-medium truncate">
                                  {formatRiwayatRingkas(h)}
                                </span>
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-sunken text-ink-2 border border-line shrink-0">
                                  Tersimpan
                                </span>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingHistory(h);
                                    setIsHistoryDialogOpen(true);
                                  }}
                                  className="text-xs font-semibold text-teal-700 hover:underline px-2 py-1 min-h-8 cursor-pointer"
                                >
                                  Ubah
                                </button>
                              </div>
                            </div>
                          ))}

                          {/* Entri Draf Baru (Bisa Diubah dan Dihapus) */}
                          {draftHistories.map((h) => (
                            <div
                              key={h.id}
                              className="p-3 flex items-center justify-between gap-3 bg-card"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="text-ink font-medium truncate">
                                  {formatRiwayatRingkas(h)}
                                </span>
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-teal-50 text-teal-700 font-medium border border-teal-700/20 shrink-0">
                                  Draf baru
                                </span>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingHistory(h);
                                    setIsHistoryDialogOpen(true);
                                  }}
                                  className="text-xs font-semibold text-teal-700 hover:underline px-2 py-1 min-h-8 cursor-pointer"
                                >
                                  Ubah
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDraftHistories((prev) =>
                                      prev.filter((d) => d.id !== h.id),
                                    );
                                  }}
                                  className="text-xs font-semibold text-danger hover:underline px-2 py-1 min-h-8 cursor-pointer"
                                >
                                  Hapus
                                </button>
                              </div>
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
                      className="p-3 rounded-lg border border-danger/40 bg-danger-bg text-danger text-xs flex items-center gap-2"
                    >
                      <AlertCircle size={15} className="shrink-0" aria-hidden />
                      <span>{riwayatError}</span>
                    </div>
                  )}
                </div>
              ) : (
                /* ANC berikutnya: satu baris ringkasan baca-saja ("G2 P1 A0") dengan tombol teks "Lihat riwayat" yang membuka daftar ringkas; tautan "Ubah lewat tab Riwayat kehamilan di profil pasien" (tab baru) */
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-lg border border-line bg-sunken/40">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-ink tabular-nums">
                        {gpaResult.formatted}
                      </span>
                      <span className="text-xs text-ink-2">
                        ({savedHistories.length} riwayat lampau)
                      </span>
                    </div>

                    <div className="flex items-center gap-4">
                      {savedHistories.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setShowSubsequentHistoryList((prev) => !prev)
                          }
                          className="text-xs font-semibold text-teal-700 hover:underline min-h-8 cursor-pointer"
                        >
                          {showSubsequentHistoryList
                            ? "Sembunyikan riwayat"
                            : "Lihat riwayat"}
                        </button>
                      )}
                      <a
                        href={`/bidan/pasien/${patientId}?tab=kehamilan`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-semibold text-teal-700 hover:text-teal-800 underline underline-offset-2"
                      >
                        Ubah lewat tab Riwayat kehamilan di profil pasien
                      </a>
                    </div>
                  </div>

                  {showSubsequentHistoryList && savedHistories.length > 0 && (
                    <div className="divide-y divide-line border border-line rounded-lg bg-card text-xs overflow-hidden">
                      {savedHistories.map((h) => (
                        <div key={h.id} className="p-3 text-ink font-medium">
                          {formatRiwayatRingkas(h)}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Tombol Navigasi Langkah 2: menempel di bawah layar pada HP */}
            <div className="sticky bottom-0 bg-card border-t border-line -mx-5 -mb-5 sm:static sm:mx-0 sm:mb-0 sm:border-0 p-4 sm:p-0 sm:pt-6 sm:border-t sm:border-line flex items-center justify-between z-10">
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setStep(1);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="min-h-12 px-4 text-xs font-semibold"
              >
                <ArrowLeft size={16} className="mr-1.5" aria-hidden />
                <span>Kembali</span>
              </Button>

              <Button
                type="button"
                variant="primary"
                onClick={handleNextStep2}
                className="min-h-12 w-auto"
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
            {/* Puncak: dua angka besar saja, Usia kehamilan dan HPL (ValueTile) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <ValueTile
                label="Usia Kehamilan"
                value={calculatedResults ? calculatedResults.usia.minggu : "-"}
                unit={calculatedResults ? "minggu" : undefined}
                subtext={
                  calculatedResults
                    ? `${calculatedResults.usia.hari} hari (${calculatedResults.usiaText})`
                    : undefined
                }
                icon={<Baby size={18} />}
              />
              <ValueTile
                label="Hari Perkiraan Lahir (HPL)"
                value={calculatedResults ? calculatedResults.hplText : "-"}
                icon={<Calendar size={18} />}
              />
            </div>

            {/* Empat kelompok baris 'label : nilai' (daftar definisi, bukan tile) */}
            <div className="space-y-4">
              {/* Kelompok 1: Kunjungan dan kehamilan */}
              <div className="rounded-xl border border-line bg-card p-4 space-y-2.5">
                <div className="flex items-center justify-between border-b border-line pb-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-ink">
                    Kunjungan dan kehamilan
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setStep(1);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="text-xs font-semibold text-teal-700 hover:underline min-h-8 px-1 cursor-pointer"
                  >
                    Ubah
                  </button>
                </div>
                <dl className="divide-y divide-line/60 text-xs">
                  <div className="flex items-center justify-between py-2">
                    <dt className="text-ink-2">Tanggal kunjungan</dt>
                    <dd className="font-medium text-ink tabular-nums">
                      {formValues.tanggalKunjungan ? (
                        formatTanggal(formValues.tanggalKunjungan)
                      ) : (
                        <span className="text-ink-2">-</span>
                      )}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <dt className="text-ink-2">Hari Pertama Haid Terakhir (HPHT)</dt>
                    <dd className="font-medium text-ink tabular-nums">
                      {formValues.hpht ? (
                        formatTanggal(formValues.hpht)
                      ) : (
                        <span className="text-ink-2">-</span>
                      )}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Kelompok 2: Pemeriksaan fisik */}
              <div className="rounded-xl border border-line bg-card p-4 space-y-2.5">
                <div className="flex items-center justify-between border-b border-line pb-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-ink">
                    Pemeriksaan fisik
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setStep(1);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="text-xs font-semibold text-teal-700 hover:underline min-h-8 px-1 cursor-pointer"
                  >
                    Ubah
                  </button>
                </div>
                <dl className="divide-y divide-line/60 text-xs">
                  <div className="flex items-center justify-between py-2">
                    <dt className="text-ink-2">Tekanan darah</dt>
                    <dd className="font-medium text-ink tabular-nums">
                      {formValues.sistolik && formValues.diastolik ? (
                        `${formValues.sistolik}/${formValues.diastolik} mmHg`
                      ) : (
                        <span className="text-ink-2">-</span>
                      )}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <dt className="text-ink-2">Berat badan</dt>
                    <dd className="font-medium text-ink tabular-nums">
                      {formValues.beratBadanKg ? (
                        `${formValues.beratBadanKg} kg`
                      ) : (
                        <span className="text-ink-2">-</span>
                      )}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <dt className="text-ink-2">Tinggi badan</dt>
                    <dd className="font-medium text-ink tabular-nums">
                      {formValues.tinggiBadanCm ? (
                        `${formValues.tinggiBadanCm} cm`
                      ) : (
                        <span className="text-ink-2">-</span>
                      )}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <dt className="text-ink-2">Lingkar Lengan Atas (LILA)</dt>
                    <dd className="font-medium text-ink tabular-nums">
                      {formValues.lilaCm ? (
                        `${formValues.lilaCm} cm`
                      ) : (
                        <span className="text-ink-2">-</span>
                      )}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <dt className="text-ink-2">Indeks Massa Tubuh (IMT)</dt>
                    <dd>
                      {liveImt !== null && liveKategori !== null ? (
                        <div className="flex items-center gap-2">
                          <span className="tabular-nums font-medium text-ink">
                            {liveImt.toString().replace(".", ",")} kg/m²
                          </span>
                          <Badge
                            variant={liveKategori === "Normal" ? "success" : "warning"}
                            icon={
                              liveKategori === "Normal" ? (
                                <CheckCircle2 size={12} />
                              ) : (
                                <AlertCircle size={12} />
                              )
                            }
                          >
                            {liveKategori}
                          </Badge>
                        </div>
                      ) : (
                        <span className="text-ink-2">-</span>
                      )}
                    </dd>
                  </div>
                  {/* Diagnosis: Risiko KEK tampil sebagai satu baris Badge Peringatan di kelompok Pemeriksaan fisik, hanya bila LILA < 23,5 */}
                  {liveRisikoKek && (
                    <div className="flex items-center justify-between py-2">
                      <dt className="text-ink-2 font-medium">Diagnosis</dt>
                      <dd>
                        <Badge variant="warning" icon={<AlertTriangle size={12} />}>
                          Risiko KEK (LILA &lt; 23,5 cm)
                        </Badge>
                      </dd>
                    </div>
                  )}
                  <div className="flex items-center justify-between py-2">
                    <dt className="text-ink-2">Keluhan</dt>
                    <dd className="font-medium text-ink max-w-xs text-right">
                      {formValues.keluhan && formValues.keluhan.trim() !== "" ? (
                        formValues.keluhan
                      ) : (
                        <span className="text-ink-2">-</span>
                      )}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Kelompok 3: Pemeriksaan kandungan */}
              <div className="rounded-xl border border-line bg-card p-4 space-y-2.5">
                <div className="flex items-center justify-between border-b border-line pb-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-ink">
                    Pemeriksaan kandungan
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setStep(2);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="text-xs font-semibold text-teal-700 hover:underline min-h-8 px-1 cursor-pointer"
                  >
                    Ubah
                  </button>
                </div>
                <dl className="divide-y divide-line/60 text-xs">
                  <div className="flex items-center justify-between py-2">
                    <dt className="text-ink-2">Tinggi fundus (TFU)</dt>
                    <dd className="font-medium text-ink tabular-nums">
                      {formValues.tinggiFundusCm ? (
                        `${formValues.tinggiFundusCm} cm`
                      ) : (
                        <span className="text-ink-2">-</span>
                      )}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <dt className="text-ink-2">DJJ</dt>
                    <dd className="font-medium text-ink tabular-nums">
                      {formValues.djj ? (
                        `${formValues.djj} per menit`
                      ) : (
                        <span className="text-ink-2">-</span>
                      )}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <dt className="text-ink-2">Status imunisasi Td</dt>
                    <dd className="text-right">
                      {formValues.statusTd ? (
                        <div>
                          <span className="font-semibold text-ink">
                            {formatStatusTd(formValues.statusTd)}
                          </span>
                          <p className="text-[11px] text-ink-2 mt-0.5 max-w-xs text-right">
                            {getStatusTdKeterangan(formValues.statusTd)}
                          </p>
                        </div>
                      ) : (
                        <span className="text-ink-2">-</span>
                      )}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Kelompok 4: Riwayat kehamilan */}
              <div className="rounded-xl border border-line bg-card p-4 space-y-2.5">
                <div className="flex items-center justify-between border-b border-line pb-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-ink">
                    Riwayat kehamilan
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setStep(2);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="text-xs font-semibold text-teal-700 hover:underline min-h-8 px-1 cursor-pointer"
                  >
                    Ubah
                  </button>
                </div>
                <dl className="divide-y divide-line/60 text-xs">
                  <div className="flex items-center justify-between py-2">
                    <dt className="text-ink-2">Status obstetri (G P A)</dt>
                    <dd className="font-medium text-ink tabular-nums">
                      {isFirstAnc && riwayatPilihan === "PERTAMA"
                        ? "G1 P0 A0"
                        : gpaResult.formatted}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <dt className="text-ink-2">Jumlah entri riwayat lampau</dt>
                    <dd className="font-medium text-ink tabular-nums">
                      {isFirstAnc && riwayatPilihan === "PERTAMA"
                        ? "0 entri"
                        : `${activeHistories.length} entri`}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            {/* Kolom Catatan Bidan (opsional) */}
            <div className="pt-4 border-t border-line space-y-4">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="anc-catatan"
                  className="text-sm font-medium text-ink leading-tight"
                >
                  Catatan bidan (opsional)
                </label>
                <textarea
                  id="anc-catatan"
                  rows={3}
                  placeholder="Catatan khusus kondisi ibu atau anjuran kontrol kembali"
                  className="w-full px-3 py-2 text-sm text-ink bg-white border border-line rounded-lg placeholder:text-line-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 transition-colors"
                  {...register("catatan")}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="anc-tindakan"
                  className="text-sm font-medium text-ink leading-tight"
                >
                  Tindakan & konseling (opsional)
                </label>
                <textarea
                  id="anc-tindakan"
                  rows={2}
                  placeholder="Contoh: Pemberian vitamin penambah darah (Fe), edukasi gizi seimbang"
                  className="w-full px-3 py-2 text-sm text-ink bg-white border border-line rounded-lg placeholder:text-line-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 transition-colors"
                  {...register("tindakan")}
                />
              </div>
            </div>

            {/* Tombol Navigasi Langkah 3 / Simpan: menempel di bawah layar pada HP */}
            <div className="sticky bottom-0 bg-card border-t border-line -mx-5 -mb-5 sm:static sm:mx-0 sm:mb-0 sm:border-0 p-4 sm:p-0 sm:pt-6 sm:border-t sm:border-line flex items-center justify-between z-10">
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setStep(2);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                disabled={isPending}
                className="min-h-12 px-4 text-xs font-semibold"
              >
                <ArrowLeft size={16} className="mr-1.5" aria-hidden />
                <span>Kembali</span>
              </Button>

              <Button
                id="simpan-anc-btn"
                type="submit"
                variant="primary"
                disabled={!isOnline || isPending}
                aria-busy={isPending}
                className="min-h-12 w-auto"
              >
                {!isOnline
                  ? "Simpan saat online"
                  : isPending
                  ? "Menyimpan pemeriksaan…"
                  : "Simpan kunjungan"}
              </Button>
            </div>
          </div>
        )}
      </form>

      {/* Modal Dialog Tambah / Ubah Riwayat Kehamilan */}
      <PregnancyHistoryDialog
        isOpen={isHistoryDialogOpen}
        onClose={() => {
          setIsHistoryDialogOpen(false);
          setEditingHistory(null);
        }}
        patientId={patientId}
        patientTahunLahir={patientTahunLahir}
        initialData={editingHistory}
        onSaveDraft={(record) => {
          setDraftHistories((prev) => {
            const idx = prev.findIndex((d) => d.id === record.id);
            if (idx >= 0) {
              const updated = [...prev];
              updated[idx] = record;
              return updated.sort((a, b) => a.tahun - b.tahun);
            }
            return [...prev, record].sort((a, b) => a.tahun - b.tahun);
          });
          setRiwayatError(null);
          setIsHistoryDialogOpen(false);
          setEditingHistory(null);
        }}
        onSuccess={(record) => {
          setSavedHistories((prev) => {
            const idx = prev.findIndex((d) => d.id === record.id);
            if (idx >= 0) {
              const updated = [...prev];
              updated[idx] = record;
              return updated.sort((a, b) => a.tahun - b.tahun);
            }
            return [...prev, record].sort((a, b) => a.tahun - b.tahun);
          });
          setRiwayatError(null);
          setIsHistoryDialogOpen(false);
          setEditingHistory(null);
        }}
      />
    </div>
  );
}

