"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

export type ToastType = "success" | "error" | "info";

interface ToastProps {
  message: string;
  type?: ToastType;
  duration?: number;
  onClose?: () => void;
  className?: string;
}

const typeStyles: Record<ToastType, { bg: string; icon: React.ReactNode; text: string; border: string }> = {
  success: {
    bg: "bg-success-bg",
    text: "text-success",
    border: "border-success/30",
    icon: <CheckCircle2 size={18} aria-hidden />,
  },
  error: {
    bg: "bg-danger-bg",
    text: "text-danger",
    border: "border-danger/30",
    icon: <AlertCircle size={18} aria-hidden />,
  },
  info: {
    bg: "bg-sunken",
    text: "text-ink",
    border: "border-line",
    icon: <Info size={18} aria-hidden />,
  },
};

/**
 * Toast: notifikasi status aksesibel (role="status").
 * Tampil di kepala halaman, DI DALAM alur dokumen (bukan fixed), sehingga tidak
 * menutupi header menempel, tombol aksi, maupun isi halaman.
 */
export function Toast({
  message,
  type = "success",
  duration = 5000,
  onClose,
  className = "",
}: ToastProps) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (duration > 0) {
      const timer = setTimeout(() => {
        setVisible(false);
        onClose?.();
      }, duration);
      return () => clearTimeout(timer);
    }
  }, [duration, onClose]);

  if (!visible) return null;

  const current = typeStyles[type];

  return (
    <div
      role="status"
      aria-live="polite"
      className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-md border ${current.bg} ${current.border} ${className}`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <span className={`shrink-0 ${current.text}`}>{current.icon}</span>
        <p className={`text-sm font-medium ${current.text} leading-tight wrap-break-word`}>
          {message}
        </p>
      </div>

      <button
        type="button"
        onClick={() => {
          setVisible(false);
          onClose?.();
        }}
        aria-label="Tutup pemberitahuan"
        className={`shrink-0 -my-2 -mr-2 flex min-h-11 min-w-11 items-center justify-center rounded-sm hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 ${current.text}`}
      >
        <X size={16} aria-hidden />
      </button>
    </div>
  );
}
