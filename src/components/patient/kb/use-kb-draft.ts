"use client";

import { useState, useEffect } from "react";
import type { UseFormReset } from "react-hook-form";
import type { KbVisitInput } from "./types";

export const KB_DRAFT_VERSION = 1;

interface UseKbDraftProps {
  patientId: string;
  formValues: Partial<KbVisitInput>;
  reset: UseFormReset<KbVisitInput>;
}

export function useKbDraft({
  patientId,
  formValues,
  reset,
}: UseKbDraftProps) {
  const draftKey = `pmb_kb_draft_${patientId}`;

  const [draftRestored, setDraftRestored] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      const saved = localStorage.getItem(draftKey);
      if (!saved) return false;
      const parsed = JSON.parse(saved);
      return parsed?.version === KB_DRAFT_VERSION && !!parsed?.formValues;
    } catch {
      return false;
    }
  });

  useEffect(() => {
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
          localStorage.removeItem(draftKey);
        }
      }
    } catch {
      // ignore
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftKey]);

  useEffect(() => {
    if (typeof window === "undefined") return;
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
