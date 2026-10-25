import React from "react";
import Link from "next/link";
import { ArrowLeft, AlertCircle, WifiOff, RotateCcw, CheckCircle2 } from "lucide-react";

export interface AncWizardHeaderProps {
  patientId: string;
  patientNama: string;
  step: 1 | 2 | 3 | 4;
  isOnline: boolean;
  draftRestored: boolean;
  onResetDraft: () => void;
  allErrors: Array<string | { id?: string; teks: string; langkah?: number }>;
  onGoToStep?: (step: 1 | 2 | 3 | 4) => void;
}

export function AncWizardHeader({
  patientId,
  patientNama,
  step,
  isOnline,
  draftRestored,
  onResetDraft,
  allErrors,
  onGoToStep,
}: AncWizardHeaderProps) {
  return (
    <div className="space-y-6">
      <div>
        <Link
          href={`/bidan/pasien/${patientId}/kunjungan/baru`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-2 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded p-1"
        >
          <ArrowLeft size={16} aria-hidden />
          <span>Batal & Kembali</span>
        </Link>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs font-medium text-ink-2">
          <span>Pasien: <strong className="text-ink">{patientNama}</strong></span>
          <span className="font-semibold text-teal-700 tabular-nums">
            Langkah {step} dari 4
          </span>
        </div>

        <div
          role="progressbar"
          aria-valuenow={step}
          aria-valuemin={1}
          aria-valuemax={4}
          aria-label={`Langkah ${step} dari 4`}
          className="grid grid-cols-4 gap-2"
        >
          <div
            className={`h-1.5 rounded-full transition-colors ${
              step >= 1 ? "bg-teal-700" : "bg-sunken"
            }`}
          />
          <div
            className={`h-1.5 rounded-full transition-colors ${
              step >= 2 ? "bg-teal-700" : "bg-sunken"
            }`}
          />
          <div
            className={`h-1.5 rounded-full transition-colors ${
              step >= 3 ? "bg-teal-700" : "bg-sunken"
            }`}
          />
          <div
            className={`h-1.5 rounded-full transition-colors ${
              step === 4 ? "bg-teal-700" : "bg-sunken"
            }`}
          />
        </div>

        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-ink leading-tight">
            {step === 1 && "Pemeriksaan Fisik"}
            {step === 2 && "Kehamilan"}
            {step === 3 && "Obat"}
            {step === 4 && "Tinjau"}
          </h1>
          <p className="text-xs sm:text-sm text-ink-2 mt-0.5">
            {step === 1 && "Catat tanggal kunjungan, HPHT, tanda vital, dan hasil pemeriksaan fisik"}
            {step === 2 && "Catat pemeriksaan kandungan, imunisasi Td, dan riwayat kehamilan"}
            {step === 3 && "Pemberian obat dari inventaris klinik atau obat lain (opsional)"}
            {step === 4 && "Ikhtisar kunjungan dan riwayat sebelum disimpan ke rekam medis"}
          </p>
        </div>
      </div>

      {!isOnline && (
        <div
          role="alert"
          className="p-3.5 rounded-md border border-warning/40 bg-warning-bg flex items-center gap-3 text-warning text-xs font-medium"
        >
          <WifiOff size={18} className="shrink-0" aria-hidden />
          <p>Tidak ada koneksi. Data yang kamu ketik tetap aman di perangkat ini.</p>
        </div>
      )}

      {draftRestored && (
        <div className="p-3 rounded-md border border-line bg-card flex items-center justify-between gap-3 text-xs text-ink-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={16} className="text-teal-700 shrink-0" aria-hidden />
            <span>Draf formulir sebelumnya dipulihkan secara otomatis.</span>
          </div>
          <button
            type="button"
            onClick={onResetDraft}
            className="text-xs font-semibold text-danger hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw size={12} aria-hidden />
            <span>Reset draf</span>
          </button>
        </div>
      )}

      {allErrors.length > 0 && (
        <div
          role="alert"
          aria-live="assertive"
          className="p-4 rounded-sm border border-danger bg-danger-bg space-y-1.5"
        >
          <div className="flex items-center gap-2 text-danger font-medium text-sm">
            <AlertCircle size={18} aria-hidden />
            <span>Mohon periksa isian formulir:</span>
          </div>
          <ul className="list-disc list-inside space-y-1 text-xs text-danger pl-1">
            {allErrors.map((err, idx) => {
              const teks = typeof err === "string" ? err : err.teks;
              const targetId = typeof err === "string" ? undefined : err.id;
              const targetLangkah =
                typeof err === "string" ? undefined : err.langkah;

              const handleClick = () => {
                if (targetLangkah && targetLangkah !== step && onGoToStep) {
                  onGoToStep(targetLangkah as 1 | 2 | 3 | 4);
                }
                if (targetId) {
                  setTimeout(() => {
                    const el = document.getElementById(targetId);
                    el?.focus();
                    el?.scrollIntoView({ behavior: "smooth", block: "center" });
                  }, 50);
                }
              };

              return (
                <li key={idx}>
                  {targetId || targetLangkah ? (
                    <button
                      type="button"
                      onClick={handleClick}
                      className="text-left underline hover:text-danger/80 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-danger"
                    >
                      {teks}
                    </button>
                  ) : (
                    <span>{teks}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
