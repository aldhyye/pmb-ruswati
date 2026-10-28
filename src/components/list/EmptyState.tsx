"use client";

import { usePathname, useRouter } from "next/navigation";
import { FolderOpen, RotateCcw } from "lucide-react";

interface EmptyStateProps {
  pesan?: string;
  message?: string;
  subpesan?: string;
  onReset?: () => void;
  resetUrl?: string;
  className?: string;
}

export function EmptyState({
  pesan,
  message,
  subpesan = "Coba ubah rentang tanggal atau kata kunci pencarian Anda.",
  onReset,
  resetUrl,
  className = "",
}: EmptyStateProps) {
  const teksPesan = pesan || message || "Tidak ada data pada periode ini.";
  const router = useRouter();
  const pathname = usePathname();

  const handleReset = () => {
    if (onReset) {
      onReset();
    } else if (resetUrl) {
      router.push(resetUrl);
    } else {
      router.push(pathname);
    }
  };

  return (
    <div
      className={`p-8 sm:p-12 text-center bg-card border border-line rounded-xl flex flex-col items-center justify-center space-y-3 ${className}`}
    >
      <div className="w-12 h-12 rounded-full bg-sunken flex items-center justify-center text-ink-2">
        <FolderOpen size={24} aria-hidden />
      </div>

      <div className="space-y-1">
        <p className="text-sm font-semibold text-ink">{teksPesan}</p>
        {subpesan && <p className="text-xs text-ink-2 max-w-sm">{subpesan}</p>}
      </div>

      <button
        type="button"
        onClick={handleReset}
        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-teal-700 bg-teal-50 hover:bg-teal-100 rounded-lg border border-teal-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-11 mt-1"
      >
        <RotateCcw size={14} aria-hidden />
        <span>Atur ulang filter</span>
      </button>
    </div>
  );
}
