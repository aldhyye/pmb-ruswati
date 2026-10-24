"use client";

import { useState, useEffect } from "react";
import type { UseFormReset } from "react-hook-form";
import type { AncVisitInput } from "@/lib/validation/anc";
import type { PregnancyHistoryRecordItem } from "@/app/bidan/pasien/[id]/riwayat-kehamilan/actions";
import { getTodayJakartaYmd } from "@/lib/pregnancy";
import type { StatusTdCode } from "@/lib/td";

export const DRAFT_VERSION = 3;

interface UseAncDraftProps {
  patientId: string;
  initialPregnancyHistories?: PregnancyHistoryRecordItem[];
  lastTb?: number | null;
  lastHpht?: string | null;
  initialStatusTd?: StatusTdCode;
  formValues: Partial<AncVisitInput>;
  reset: UseFormReset<AncVisitInput>;
}

export function useAncDraft({
  patientId,
  initialPregnancyHistories = [],
  lastTb,
  lastHpht,
  initialStatusTd,
  formValues,
  reset,
}: UseAncDraftProps) {
  const draftKey = `pmb_anc_draft_${patientId}`;

  const [savedHistories, setSavedHistories] = useState<PregnancyHistoryRecordItem[]>(
    initialPregnancyHistories || [],
  );

  const [draftHistories, setDraftHistories] = useState<PregnancyHistoryRecordItem[]>(() => {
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

  const [riwayatPilihan, setRiwayatPilihan] = useState<"" | "PERTAMA" | "ADA_RIWAYAT">(() => {
    if (initialPregnancyHistories.length > 0) return "ADA_RIWAYAT";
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
  };

  const clearDraft = () => {
    localStorage.removeItem(draftKey);
  };

  return {
    savedHistories,
    setSavedHistories,
    draftHistories,
    setDraftHistories,
    riwayatPilihan,
    setRiwayatPilihan,
    riwayatError,
    setRiwayatError,
    draftRestored,
    handleResetDraft,
    clearDraft,
  };
}
