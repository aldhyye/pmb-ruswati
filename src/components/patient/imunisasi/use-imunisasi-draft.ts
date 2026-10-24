"use client";

import { useState, useEffect } from "react";
import type { UseFormReset } from "react-hook-form";
import type { ImmunizationVisitInput } from "./types";

export const IMUNISASI_DRAFT_VERSION = 1;

interface UseImunisasiDraftProps {
  patientId: string;
  formValues: Partial<ImmunizationVisitInput>;
  reset: UseFormReset<ImmunizationVisitInput>;
}

export function useImunisasiDraft({
  patientId,
  formValues,
  reset,
}: UseImunisasiDraftProps) {
  const draftKey = `pmb_imunisasi_draft_${patientId}`;

  const [draftRestored, setDraftRestored] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      const saved = localStorage.getItem(`pmb_imunisasi_draft_${patientId}`);
      if (!saved) return false;
      const parsed = JSON.parse(saved);
      return parsed?.version === IMUNISASI_DRAFT_VERSION && !!parsed?.formValues;
    } catch {
      return false;
    }
  });

  // Pulihkan data draf saat komponen mount
  useEffect(() => {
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
          localStorage.removeItem(draftKey);
        }
      }
    } catch {
      // ignore
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftKey]);

  // Simpan berkala ke localStorage
  useEffect(() => {
    if (typeof window === "undefined") return;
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
  }, [draftKey, formValues]);

  const clearDraft = () => {
    try {
      localStorage.removeItem(draftKey);
      setDraftRestored(false);
    } catch {
      // ignore
    }
  };

  return {
    draftRestored,
    clearDraft,
  };
}
