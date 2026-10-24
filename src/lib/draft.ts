"use client";

import { useSyncExternalStore } from "react";

/**
 * Utilitas pengelolaan draf lokal PMB Ruswati.
 * Menggunakan useSyncExternalStore agar aman dari hydration mismatch pada SSR Next.js.
 */

const dismissedDraftKeys = new Set<string>();
const draftListeners = new Set<() => void>();

export function notifyDraftChange(): void {
  draftListeners.forEach((listener) => {
    try {
      listener();
    } catch {
      // ignore
    }
  });
}

export function subscribeDraft(callback: () => void): () => void {
  draftListeners.add(callback);
  return () => {
    draftListeners.delete(callback);
  };
}

export function dismissDraft(draftKey: string): void {
  dismissedDraftKeys.add(draftKey);
  if (typeof window !== "undefined") {
    try {
      localStorage.removeItem(draftKey);
    } catch {
      // ignore
    }
  }
  notifyDraftChange();
}

export function clearAllPmbDrafts(): void {
  if (typeof window === "undefined" || !window.localStorage) return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith("pmb_")) {
        keysToRemove.push(key);
      }
    }
    for (const key of keysToRemove) {
      localStorage.removeItem(key);
      dismissedDraftKeys.add(key);
    }
    notifyDraftChange();
  } catch {
    // Abaikan jika localStorage diblokir oleh browser
  }
}

export function useIsDraftRestored(draftKey: string, version: number): boolean {
  return useSyncExternalStore(
    subscribeDraft,
    () => {
      if (typeof window === "undefined") return false;
      if (dismissedDraftKeys.has(draftKey)) return false;
      try {
        const saved = localStorage.getItem(draftKey);
        if (!saved) return false;
        const parsed = JSON.parse(saved);
        return parsed?.version === version && !!parsed?.formValues;
      } catch {
        return false;
      }
    },
    () => false,
  );
}
