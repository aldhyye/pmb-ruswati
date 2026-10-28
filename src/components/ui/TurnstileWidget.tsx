"use client";

import React, { useEffect, useRef } from "react";

export const TURNSTILE_SCRIPT_SRC =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

export interface TurnstileRenderOptions {
  sitekey: string;
  appearance?: "always" | "execute" | "interaction-only";
  callback?: (token: string) => void;
  "expired-callback"?: () => void;
  "error-callback"?: () => void;
}

export interface TurnstileApi {
  render: (
    container: HTMLElement | string,
    options: TurnstileRenderOptions,
  ) => string;
  reset: (widgetId?: string) => void;
  remove: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

export function getTurnstileSiteKey(overrideKey?: string): string {
  if (overrideKey !== undefined) {
    return overrideKey.trim();
  }
  return (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "").trim();
}

export interface TurnstileWidgetProps {
  /** Callback saat token CAPTCHA diterima atau dikosongkan (null). */
  onTokenChange: (token: string | null) => void;
  /** Nilai token saat ini untuk disisipkan ke input tersembunyi FormData. */
  token: string | null;
  /** Ubah angka/kunci ini setelah setiap percobaan kirim untuk mereset widget. */
  resetKey?: number;
  /** Opsional override site key (bawaan membaca NEXT_PUBLIC_TURNSTILE_SITE_KEY). */
  siteKey?: string;
}

export function TurnstileWidget({
  onTokenChange,
  token,
  resetKey = 0,
  siteKey,
}: TurnstileWidgetProps) {
  const resolvedSiteKey = getTurnstileSiteKey(siteKey);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);
  const onTokenChangeRef = useRef(onTokenChange);

  useEffect(() => {
    onTokenChangeRef.current = onTokenChange;
  }, [onTokenChange]);

  // Muat skrip Turnstile dan render widget dengan appearance="interaction-only"
  useEffect(() => {
    if (!resolvedSiteKey) return;

    let cancelled = false;

    const mountWidget = () => {
      if (
        cancelled ||
        !containerRef.current ||
        !window.turnstile ||
        widgetIdRef.current !== null
      ) {
        return;
      }

      widgetIdRef.current = window.turnstile.render(containerRef.current, {
        sitekey: resolvedSiteKey,
        appearance: "interaction-only",
        callback: (newToken: string) => {
          if (!cancelled) {
            onTokenChangeRef.current(newToken);
          }
        },
        "expired-callback": () => {
          if (!cancelled) {
            onTokenChangeRef.current(null);
            if (widgetIdRef.current !== null && window.turnstile) {
              window.turnstile.reset(widgetIdRef.current);
            }
          }
        },
        "error-callback": () => {
          if (!cancelled) {
            onTokenChangeRef.current(null);
            if (widgetIdRef.current !== null && window.turnstile) {
              window.turnstile.reset(widgetIdRef.current);
            }
          }
        },
      });
    };

    if (typeof window !== "undefined" && window.turnstile) {
      mountWidget();
    } else if (typeof document !== "undefined") {
      let scriptEl = document.querySelector<HTMLScriptElement>(
        `script[src="${TURNSTILE_SCRIPT_SRC}"]`,
      );

      if (!scriptEl) {
        scriptEl = document.createElement("script");
        scriptEl.src = TURNSTILE_SCRIPT_SRC;
        scriptEl.async = true;
        scriptEl.defer = true;
        document.head.appendChild(scriptEl);
      }

      const handleLoad = () => {
        mountWidget();
      };

      scriptEl.addEventListener("load", handleLoad);

      return () => {
        cancelled = true;
        scriptEl?.removeEventListener("load", handleLoad);
        if (widgetIdRef.current !== null && window.turnstile) {
          window.turnstile.remove(widgetIdRef.current);
          widgetIdRef.current = null;
        }
      };
    }

    return () => {
      cancelled = true;
      if (widgetIdRef.current !== null && window.turnstile) {
        window.turnstile.remove(widgetIdRef.current);
        widgetIdRef.current = null;
      }
    };
  }, [resolvedSiteKey]);

  // Reset token setelah setiap percobaan kirim (resetKey bertambah)
  useEffect(() => {
    if (!resolvedSiteKey || resetKey === 0) return;
    onTokenChangeRef.current(null);
    if (widgetIdRef.current !== null && window.turnstile) {
      window.turnstile.reset(widgetIdRef.current);
    }
  }, [resetKey, resolvedSiteKey]);

  if (!resolvedSiteKey) {
    return null;
  }

  return (
    <div data-testid="turnstile-wrapper" className="min-h-0">
      <div ref={containerRef} data-testid="turnstile-container" />
      <input type="hidden" name="captchaToken" value={token ?? ""} />
    </div>
  );
}
