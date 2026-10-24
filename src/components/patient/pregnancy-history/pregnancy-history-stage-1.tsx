import React from "react";
import { Button } from "@/components/ui/Button";
import { AlertCircle, Baby, HeartCrack } from "lucide-react";
import type { HasilKehamilan } from "@/lib/pregnancy-history-utils";

interface PregnancyHistoryStage1Props {
  changeNotification: string | null;
  onSelectHasil: (hasil: HasilKehamilan) => void;
  onClose: () => void;
}

export function PregnancyHistoryStage1({
  changeNotification,
  onSelectHasil,
  onClose,
}: PregnancyHistoryStage1Props) {
  return (
    <div className="overflow-y-auto p-5 space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-ink">
          Bagaimana hasil kehamilannya?
        </h3>
        <p className="text-xs text-ink-2 mt-0.5">
          Pilih salah satu hasil kehamilan di bawah ini untuk melanjutkan pengisian formulir.
        </p>
      </div>

      {changeNotification && (
        <div
          role="status"
          className="p-3 rounded-md bg-sunken border border-line text-xs text-ink-2 flex items-center gap-2"
        >
          <AlertCircle size={15} className="text-teal-700 shrink-0" aria-hidden />
          <span>{changeNotification}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 pt-1">
        {/* Pilihan 1: Lahir Hidup */}
        <button
          type="button"
          onClick={() => onSelectHasil("LAHIR_HIDUP")}
          className="min-h-12 p-4 rounded-xl border border-line bg-card hover:bg-teal-50 hover:border-teal-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 transition-colors flex items-center gap-3.5 text-left group cursor-pointer"
        >
          <div className="w-10 h-10 rounded-full bg-teal-50 text-teal-700 border border-teal-700/20 flex items-center justify-center shrink-0 group-hover:bg-teal-700 group-hover:text-white transition-colors">
            <Baby size={20} aria-hidden />
          </div>
          <div>
            <p className="text-sm font-semibold text-ink group-hover:text-teal-800">
              Lahir hidup
            </p>
            <p className="text-xs text-ink-2">
              Bayi lahir selamat dan bernapas spontan (tunggal atau kembar)
            </p>
          </div>
        </button>

        {/* Pilihan 2: Lahir Mati */}
        <button
          type="button"
          onClick={() => onSelectHasil("LAHIR_MATI")}
          className="min-h-12 p-4 rounded-xl border border-line bg-card hover:bg-sunken hover:border-ink-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 transition-colors flex items-center gap-3.5 text-left group cursor-pointer"
        >
          <div className="w-10 h-10 rounded-full bg-sunken text-ink-2 border border-line flex items-center justify-center shrink-0 group-hover:bg-ink-2 group-hover:text-white transition-colors">
            <HeartCrack size={20} aria-hidden />
          </div>
          <div>
            <p className="text-sm font-semibold text-ink">
              Lahir mati
            </p>
            <p className="text-xs text-ink-2">
              Kelahiran mati (stillbirth) setelah usia kehamilan 20–28 minggu
            </p>
          </div>
        </button>

        {/* Pilihan 3: Keguguran */}
        <button
          type="button"
          onClick={() => onSelectHasil("KEGUGURAN")}
          className="min-h-12 p-4 rounded-xl border border-line bg-card hover:bg-danger-bg hover:border-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 transition-colors flex items-center gap-3.5 text-left group cursor-pointer"
        >
          <div className="w-10 h-10 rounded-full bg-danger-bg text-danger border border-danger/30 flex items-center justify-center shrink-0 group-hover:bg-danger group-hover:text-white transition-colors">
            <AlertCircle size={20} aria-hidden />
          </div>
          <div>
            <p className="text-sm font-semibold text-ink group-hover:text-danger">
              Keguguran
            </p>
            <p className="text-xs text-ink-2">
              Berhentinya kehamilan sebelum janin bertahan hidup (&lt; 20 minggu)
            </p>
          </div>
        </button>
      </div>

      <div className="pt-3 border-t border-line flex justify-end">
        <Button type="button" variant="secondary" onClick={onClose}>
          Batal
        </Button>
      </div>
    </div>
  );
}
