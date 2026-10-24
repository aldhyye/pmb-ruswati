import { useState, useEffect, useMemo } from "react";
import type { UseFormTrigger } from "react-hook-form";
import type { AncVisitInput } from "@/lib/validation/anc";
import {
  hitungHplNaegele,
  hitungUsiaKehamilan,
  formatUsiaKehamilan,
} from "@/lib/pregnancy";
import { formatTanggal } from "@/lib/format";
import { hitungImt, kategoriImt, isRisikoKek } from "@/lib/anthropometry";
import { hitungGpa } from "@/lib/gpa";
import type { PregnancyHistoryRecordItem } from "@/app/bidan/pasien/[id]/riwayat-kehamilan/actions";
import type { DebouncedResults, CalculatedResults } from "./anc-auto-results-card";

interface UseAncCalculationsProps {
  formValues: Partial<AncVisitInput>;
  hphtVal?: string;
  kunjunganVal?: string;
  trigger: UseFormTrigger<AncVisitInput>;
  isFirstAnc: boolean;
  riwayatPilihan: "" | "PERTAMA" | "ADA_RIWAYAT";
  savedHistories: PregnancyHistoryRecordItem[];
  draftHistories: PregnancyHistoryRecordItem[];
}

export function useAncCalculations({
  formValues,
  hphtVal,
  kunjunganVal,
  trigger,
  isFirstAnc,
  riwayatPilihan,
  savedHistories,
  draftHistories,
}: UseAncCalculationsProps) {
  // Status GPA
  const activeHistories = isFirstAnc
    ? riwayatPilihan === "PERTAMA"
      ? []
      : [...savedHistories, ...draftHistories]
    : savedHistories;
  const gpaResult = hitungGpa(activeHistories, true);

  // Hitung IMT dan Risiko KEK secara live
  const liveImt = hitungImt(formValues.beratBadanKg, formValues.tinggiBadanCm);
  const liveKategori = liveImt !== null ? kategoriImt(liveImt) : null;
  const liveRisikoKek = isRisikoKek(formValues.lilaCm);

  // Validasi ulang HPHT otomatis saat tanggal kunjungan diubah
  useEffect(() => {
    if (kunjunganVal && hphtVal) {
      trigger("hpht");
    }
  }, [kunjunganVal, hphtVal, trigger]);

  // Hitung HPL dan Usia Kehamilan secara live
  const calculatedResults = useMemo<CalculatedResults | null>(() => {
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

  const [debouncedResults, setDebouncedResults] = useState<DebouncedResults>({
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

  return {
    activeHistories,
    gpaResult,
    liveImt,
    liveKategori,
    liveRisikoKek,
    calculatedResults,
    debouncedResults,
  };
}
