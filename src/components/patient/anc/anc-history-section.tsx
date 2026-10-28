import React, { useState } from "react";
import { Button } from "@/components/ui/Button";
import { AlertCircle, Plus } from "lucide-react";
import { GpaBadge } from "@/components/patient/GpaBadge";
import type { hitungGpa } from "@/lib/gpa";
import type { PregnancyHistoryRecordItem } from "@/app/bidan/pasien/[id]/riwayat-kehamilan/actions";
import { formatRiwayatRingkas } from "./anc-history-format";
import { AncHistoryEntryList } from "./anc-history-entry-list";

interface AncHistorySectionProps {
  isFirstAnc: boolean;
  patientId: string;
  gpaResult: ReturnType<typeof hitungGpa>;
  savedHistories: PregnancyHistoryRecordItem[];
  draftHistories: PregnancyHistoryRecordItem[];
  setDraftHistories: React.Dispatch<React.SetStateAction<PregnancyHistoryRecordItem[]>>;
  activeHistories: PregnancyHistoryRecordItem[];
  riwayatPilihan: "" | "PERTAMA" | "ADA_RIWAYAT";
  setRiwayatPilihan: (val: "" | "PERTAMA" | "ADA_RIWAYAT") => void;
  riwayatError: string | null;
  setRiwayatError: (err: string | null) => void;
  onOpenAddHistory: () => void;
  onOpenEditHistory: (h: PregnancyHistoryRecordItem) => void;
}

export function AncHistorySection({
  isFirstAnc,
  patientId,
  gpaResult,
  savedHistories,
  draftHistories,
  setDraftHistories,
  activeHistories,
  riwayatPilihan,
  setRiwayatPilihan,
  riwayatError,
  setRiwayatError,
  onOpenAddHistory,
  onOpenEditHistory,
}: AncHistorySectionProps) {
  const [showSubsequentHistoryList, setShowSubsequentHistoryList] = useState(false);

  return (
    <div className="pt-8 border-t border-line space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-ink">
            Riwayat kehamilan
          </h2>
          <p className="text-xs text-ink-2 mt-0.5">
            {isFirstAnc
              ? "Wajib ditentukan pada kunjungan ANC pertama pasien."
              : "Ringkasan riwayat obstetri pasien."}
          </p>
        </div>
        <GpaBadge gpa={gpaResult} />
      </div>

      {isFirstAnc ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label
              className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer min-h-12 transition-colors ${
                riwayatPilihan === "PERTAMA"
                  ? "border-teal-700 bg-teal-50"
                  : "border-line bg-card hover:bg-sunken/40"
              } ${savedHistories.length > 0 ? "opacity-60 cursor-not-allowed" : ""}`}
            >
              <input
                type="radio"
                name="riwayatPilihan"
                value="PERTAMA"
                checked={riwayatPilihan === "PERTAMA"}
                disabled={savedHistories.length > 0}
                onChange={() => {
                  setRiwayatPilihan("PERTAMA");
                  setRiwayatError(null);
                }}
                className="mt-0.5 w-4 h-4 text-teal-700 border-line focus:ring-teal-700"
              />
              <div>
                <p className="text-sm font-semibold text-ink leading-snug">
                  Kehamilan pertama
                </p>
                <p className="text-xs text-ink-2 mt-0.5">
                  {savedHistories.length > 0
                    ? "Dinonaktifkan karena pasien sudah memiliki riwayat tersimpan"
                    : "Pasien belum pernah melahirkan atau keguguran (G1 P0 A0)"}
                </p>
              </div>
            </label>

            <label
              className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer min-h-12 transition-colors ${
                riwayatPilihan === "ADA_RIWAYAT"
                  ? "border-teal-700 bg-teal-50"
                  : "border-line bg-card hover:bg-sunken/40"
              }`}
            >
              <input
                type="radio"
                name="riwayatPilihan"
                value="ADA_RIWAYAT"
                checked={riwayatPilihan === "ADA_RIWAYAT"}
                onChange={() => {
                  setRiwayatPilihan("ADA_RIWAYAT");
                  setRiwayatError(null);
                }}
                className="mt-0.5 w-4 h-4 text-teal-700 border-line focus:ring-teal-700"
              />
              <div>
                <p className="text-sm font-semibold text-ink leading-snug">
                  Ada riwayat kehamilan sebelumnya
                </p>
                <p className="text-xs text-ink-2 mt-0.5">
                  Pernah melahirkan (hidup/mati) atau mengalami keguguran
                </p>
              </div>
            </label>
          </div>

          {riwayatPilihan === "ADA_RIWAYAT" && (
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-ink">
                  Daftar entri riwayat ({activeHistories.length})
                </span>
                <Button
                  id="anc-tambah-riwayat-draf-btn"
                  type="button"
                  variant="secondary"
                  onClick={onOpenAddHistory}
                  className="min-h-12 text-xs"
                >
                  <Plus size={14} aria-hidden />
                  <span>Tambah riwayat</span>
                </Button>
              </div>

              {activeHistories.length === 0 ? (
                <div className="p-3.5 rounded-lg bg-sunken border border-dashed border-line text-xs text-ink-2 text-center">
                  Belum ada entri riwayat. Klik tombol <strong className="text-ink">Tambah riwayat</strong> untuk mencatat kehamilan lampau.
                </div>
              ) : (
                <AncHistoryEntryList
                  savedHistories={savedHistories}
                  draftHistories={draftHistories}
                  setDraftHistories={setDraftHistories}
                  onOpenEditHistory={onOpenEditHistory}
                />
              )}
            </div>
          )}

          {riwayatError && (
            <div
              role="alert"
              className="p-3 rounded-lg border border-danger/40 bg-danger-bg text-danger text-xs flex items-center gap-2"
            >
              <AlertCircle size={15} className="shrink-0" aria-hidden />
              <span>{riwayatError}</span>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-lg border border-line bg-sunken/40">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-ink tabular-nums">
                {gpaResult.formatted}
              </span>
              <span className="text-xs text-ink-2">
                ({savedHistories.length} riwayat lampau)
              </span>
            </div>

            <div className="flex items-center gap-4">
              {savedHistories.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setShowSubsequentHistoryList((prev) => !prev)
                  }
                  className="text-xs font-semibold text-teal-700 hover:underline min-h-11 cursor-pointer"
                >
                  {showSubsequentHistoryList
                    ? "Sembunyikan riwayat"
                    : "Lihat riwayat"}
                </button>
              )}
              <a
                href={`/bidan/pasien/${patientId}?tab=kehamilan`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold text-teal-700 hover:text-teal-800 underline underline-offset-2"
              >
                Ubah lewat tab Riwayat kehamilan di profil pasien
              </a>
            </div>
          </div>

          {showSubsequentHistoryList && savedHistories.length > 0 && (
            <div className="divide-y divide-line border border-line rounded-lg bg-card text-xs overflow-hidden">
              {savedHistories.map((h) => (
                <div key={h.id} className="p-3 text-ink font-medium">
                  {formatRiwayatRingkas(h)}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
