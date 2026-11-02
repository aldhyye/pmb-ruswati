"use client";

import { useEffect, useRef } from "react";
import type { UseFormReset } from "react-hook-form";
import type { ImmunizationVisitInput } from "./types";
import { useIsDraftRestored, dismissDraft } from "@/lib/draft";

export const IMUNISASI_DRAFT_VERSION = 1;

interface UseImunisasiDraftProps {
  patientId: string;
  formValues: unknown;
  reset: UseFormReset<ImmunizationVisitInput>;
  disabled?: boolean;
}

export function useImunisasiDraft({
  patientId,
  formValues,
  reset,
  disabled = false,
}: UseImunisasiDraftProps) {
  const draftKey = `pmb_imunisasi_draft_${patientId}`;
  const draftRestored = useIsDraftRestored(draftKey, IMUNISASI_DRAFT_VERSION);
  const isLoadedRef = useRef(false);

  // Pulihkan data draf saat komponen mount
  useEffect(() => {
    if (disabled) return;
    try {
      const saved = localStorage.getItem(draftKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (
          parsed &&
          typeof parsed === "object" &&
          parsed.version === IMUNISASI_DRAFT_VERSION &&
          parsed.formValues
        ) {
          reset(parsed.formValues);
        } else {
          dismissDraft(draftKey);
        }
      }
    } catch {
      dismissDraft(draftKey);
    } finally {
      isLoadedRef.current = true;
    }
  }, [draftKey, reset, disabled]);

  // Simpan berkala ke localStorage setelah draf awal dicek
  useEffect(() => {
    if (disabled || !isLoadedRef.current) return;
    try {
      const payload = {
        version: IMUNISASI_DRAFT_VERSION,
        formValues,
        savedAt: new Date().toISOString(),
      };
      localStorage.setItem(draftKey, JSON.stringify(payload));
    } catch {
      // ignore quota exceeded
    }
  }, [draftKey, formValues, disabled]);

  const clearDraft = () => {
    dismissDraft(draftKey);
  };

  return {
    draftRestored,
    clearDraft,
  };
}
