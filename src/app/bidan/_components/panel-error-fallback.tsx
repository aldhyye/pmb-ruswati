"use client";

import React from "react";
import { AlertCircle, RotateCcw } from "lucide-react";

interface PanelErrorFallbackProps {
  onRetry?: () => void;
  className?: string;
}

export function PanelErrorFallback({
  onRetry,
  className = "",
}: PanelErrorFallbackProps) {
  return (
    <div
      className={`p-6 bg-card border border-line rounded-xl text-center space-y-3 flex flex-col items-center justify-center min-h-48 ${className}`}
    >
      <div className="w-10 h-10 rounded-full bg-danger-bg flex items-center justify-center text-danger">
        <AlertCircle size={20} aria-hidden />
      </div>
      <div>
        <p className="text-sm font-semibold text-ink">
          Panel ini belum bisa dimuat.
        </p>
        <p className="text-xs text-ink-2 mt-0.5">
          Terjadi kendala saat mengambil data panel ini.
        </p>
      </div>

      <button
        type="button"
        onClick={() => {
          if (onRetry) onRetry();
          else window.location.reload();
        }}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-line bg-card hover:bg-sunken text-xs font-semibold text-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-11"
      >
        <RotateCcw size={13} aria-hidden />
        <span>Coba lagi</span>
      </button>
    </div>
  );
}
