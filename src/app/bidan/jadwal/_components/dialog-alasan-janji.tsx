"use client";

import { useState } from "react";
import { AlertCircle } from "lucide-react";

interface DialogAlasanJanjiProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (alasan: string) => Promise<void>;
  title: string;
  description: string;
  actionLabel: string;
  isDestructive?: boolean;
}

export function DialogAlasanJanji({
  isOpen,
  onClose,
  onSubmit,
  title,
  description,
  actionLabel,
  isDestructive = true,
}: DialogAlasanJanjiProps) {
  const [alasan, setAlasan] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = alasan.trim();
    if (trimmed.length < 3) {
      setError("Alasan wajib diisi minimal 3 karakter.");
      return;
    }
    if (trimmed.length > 200) {
      setError("Alasan maksimal 200 karakter.");
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      await onSubmit(trimmed);
      setAlasan("");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="judul-dialog-bidan"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40"
    >
      <div className="bg-card border border-line rounded-lg max-w-md w-full max-h-[90dvh] overflow-y-auto p-5 sm:p-6 space-y-4">
        <div>
          <h3 id="judul-dialog-bidan" className="text-base font-semibold text-ink">{title}</h3>
          <p className="text-xs text-ink-2 mt-0.5">{description}</p>
        </div>

        {error && (
          <div
            role="alert"
            className="p-3 bg-danger-bg border border-danger/40 rounded-lg flex items-center gap-2 text-xs text-danger font-medium"
          >
            <AlertCircle size={15} className="shrink-0" aria-hidden />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="alasan-janji"
              className="block text-xs font-semibold text-ink mb-1"
            >
              Alasan <span className="text-danger">*</span>
            </label>
            <textarea
              id="alasan-janji"
              rows={3}
              value={alasan}
              onChange={(e) => setAlasan(e.target.value)}
              placeholder="Jelaskan alasan tindakan ini (minimal 3 karakter)..."
              maxLength={200}
              required
              className="w-full px-3 py-2 text-xs bg-paper border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 resize-none min-h-20"
            />
            <p className="text-xs text-ink-2 mt-1 tabular-nums text-right">
              {alasan.trim().length}/200 karakter
            </p>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-line">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-medium text-ink-2 hover:bg-sunken rounded-xl min-h-12 transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting || alasan.trim().length < 3}
              className={`px-4 py-2 text-xs font-semibold text-white rounded-xl min-h-12 transition-colors disabled:opacity-50 ${
                isDestructive
                  ? "bg-danger hover:bg-danger/90"
                  : "bg-teal-700 hover:bg-teal-800"
              }`}
            >
              {isSubmitting ? "Memproses..." : actionLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
