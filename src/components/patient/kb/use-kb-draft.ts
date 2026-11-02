"use client";

import { useEffect, useRef } from "react";
import type { UseFormReset } from "react-hook-form";
import type { KbVisitInput } from "./types";
import { useIsDraftRestored, dismissDraft } from "@/lib/draft";

export const KB_DRAFT_VERSION = 1;

interface UseKbDraftProps {
  patientId: string;
  formValues: unknown;
  reset: UseFormReset<KbVisitInput>;
  disabled?: boolean;
}

export function useKbDraft({
  patientId,
  formValues,
  reset,
  disabled = false,
}: UseKbDraftProps) {
  const draftKey = `pmb_kb_draft_${patientId}`;
  const draftRestored = useIsDraftRestored(draftKey, KB_DRAFT_VERSION);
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
          parsed.version === KB_DRAFT_VERSION &&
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
        version: KB_DRAFT_VERSION,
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
