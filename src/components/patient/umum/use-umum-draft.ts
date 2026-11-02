"use client";

import { useEffect, useRef } from "react";
import type { UseFormReset } from "react-hook-form";
import type { GeneralVisitInput } from "./types";
import { useIsDraftRestored, dismissDraft } from "@/lib/draft";

export const UMUM_DRAFT_VERSION = 1;

interface UseUmumDraftProps {
  patientId: string;
  formValues: unknown;
  reset: UseFormReset<GeneralVisitInput>;
  disabled?: boolean;
}

export function useUmumDraft({
  patientId,
  formValues,
  reset,
  disabled = false,
}: UseUmumDraftProps) {
  const draftKey = `pmb_umum_draft_${patientId}`;
  const draftRestored = useIsDraftRestored(draftKey, UMUM_DRAFT_VERSION);
  const isLoadedRef = useRef(false);

  // Pulihkan draf ke form sekali saat mount
  useEffect(() => {
    if (disabled) return;
    try {
      const saved = localStorage.getItem(draftKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (
          parsed &&
          typeof parsed === "object" &&
          parsed.version === UMUM_DRAFT_VERSION &&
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

  // Simpan otomatis ke localStorage saat isian berubah setelah mount
  useEffect(() => {
    if (disabled || !isLoadedRef.current) return;
    try {
      const payload = {
        version: UMUM_DRAFT_VERSION,
        formValues,
        savedAt: new Date().toISOString(),
      };
      localStorage.setItem(draftKey, JSON.stringify(payload));
    } catch {
      // ignore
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
