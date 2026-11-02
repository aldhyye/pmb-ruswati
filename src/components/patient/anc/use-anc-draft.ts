"use client";

import { useState, useEffect } from "react";
import type { UseFormReset } from "react-hook-form";
import type { AncVisitInput } from "@/lib/validation/anc";
import type { PregnancyHistoryRecordItem } from "@/app/bidan/pasien/[id]/riwayat-kehamilan/actions";
import { getTodayJakartaYmd } from "@/lib/pregnancy";
import type { StatusTdCode } from "@/lib/td";
import { useIsDraftRestored, dismissDraft } from "@/lib/draft";
import type { ActiveMedicineOption, PrescribedMedicineItem } from "@/components/obat-diberikan/types";

export const DRAFT_VERSION = 5;

interface UseAncDraftProps {
  patientId: string;
  initialPregnancyHistories?: PregnancyHistoryRecordItem[];
  lastTb?: number | null;
  lastHpht?: string | null;
  initialStatusTd?: StatusTdCode;
  formValues: Partial<AncVisitInput>;
  reset: UseFormReset<AncVisitInput>;
  activeMedicines?: ActiveMedicineOption[];
  disabled?: boolean;
}

export function useAncDraft({
  patientId,
  initialPregnancyHistories = [],
  lastTb,
  lastHpht,
  initialStatusTd,
  formValues,
  reset,
  activeMedicines = [],
  disabled = false,
}: UseAncDraftProps) {
  const draftKey = `pmb_anc_draft_${patientId}`;

  const [savedHistories, setSavedHistories] = useState<PregnancyHistoryRecordItem[]>(
    initialPregnancyHistories || [],
  );

  const [draftHistories, setDraftHistories] = useState<PregnancyHistoryRecordItem[]>(() => {
    if (disabled || typeof window === "undefined") return [];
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
  const [stockWarnings, setStockWarnings] = useState<Record<number, string>>(() => {
    if (typeof window === "undefined") return {};
    try {
      const saved = localStorage.getItem(`pmb_anc_draft_${patientId}`);
      if (!saved) return {};
      const parsed = JSON.parse(saved);
      if (
        parsed?.version === DRAFT_VERSION &&
        parsed?.formValues &&
        Array.isArray(parsed.formValues.medicines)
      ) {
        const warnings: Record<number, string> = {};
        parsed.formValues.medicines.forEach(
          (med: PrescribedMedicineItem, idx: number) => {
            if (med.medicineId) {
              const found = activeMedicines.find((m) => m.id === med.medicineId);
              if (!found) {
                warnings[idx] = `Obat "${med.namaObat}" sudah tidak aktif atau tidak ada di stok.`;
              } else if (found.stokTersedia <= 0) {
                warnings[idx] = `Stok "${found.nama}" habis (tersedia: 0 ${found.satuan}).`;
              } else if (Number(med.jumlahKeluar || 1) > found.stokTersedia) {
                warnings[idx] = `Stok "${found.nama}" tidak cukup (diminta: ${med.jumlahKeluar}, tersedia: ${found.stokTersedia} ${found.satuan}).`;
              }
            }
          },
        );
        return warnings;
      }
    } catch {
      // ignore
    }
    return {};
  });
  const draftRestored = useIsDraftRestored(draftKey, DRAFT_VERSION);

  // Pulihkan data draf ke form saat komponen mount dengan pengecekan nomor versi
  useEffect(() => {
    if (disabled) return;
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
          dismissDraft(draftKey);
        }
      }
    } catch {
      // Abaikan bila ada galat parsing dan buang draf yang rusak
      dismissDraft(draftKey);
    }
  }, [draftKey, reset, disabled]);


  // Simpan draf otomatis berversi ke localStorage per pasien
  useEffect(() => {
    if (disabled) return;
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
  }, [formValues, draftKey, riwayatPilihan, draftHistories, disabled]);

  const handleResetDraft = () => {
    dismissDraft(draftKey);
    reset({
      tanggalKunjungan: getTodayJakartaYmd(),
      sistolik: "",
      diastolik: "",
      beratBadanKg: "",
      tinggiBadanCm: lastTb ? String(lastTb) : "",
      lilaCm: undefined,
      statusTd: initialStatusTd,
      tinggiFundusCm: undefined,
      djj: undefined,
      keluhan: "",
      hpht: lastHpht || "",
      tindakan: "",
      catatan: "",
      medicines: [],
    });
    setDraftHistories([]);
    setRiwayatPilihan(savedHistories.length > 0 ? "ADA_RIWAYAT" : "");
    setRiwayatError(null);
    setStockWarnings({});
  };

  const clearDraft = () => {
    dismissDraft(draftKey);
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
    stockWarnings,
  };
}
