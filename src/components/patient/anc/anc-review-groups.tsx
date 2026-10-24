import React from "react";
import { formatTanggal } from "@/lib/format";
import { formatStatusTd, getStatusTdKeterangan } from "@/lib/td";
import type { hitungGpa } from "@/lib/gpa";
import type { AncVisitInput } from "@/lib/validation/anc";
import type { PregnancyHistoryRecordItem } from "@/app/bidan/pasien/[id]/riwayat-kehamilan/actions";
import { AncReviewPhysical } from "./anc-review-physical";

interface AncReviewGroupsProps {
  formValues: Partial<AncVisitInput>;
  liveImt: number | null;
  liveKategori: string | null;
  liveRisikoKek: boolean;
  isFirstAnc: boolean;
  riwayatPilihan: "" | "PERTAMA" | "ADA_RIWAYAT";
  gpaResult: ReturnType<typeof hitungGpa>;
  activeHistories: PregnancyHistoryRecordItem[];
  onGoToStep: (step: 1 | 2) => void;
}

export function AncReviewGroups({
  formValues,
  liveImt,
  liveKategori,
  liveRisikoKek,
  isFirstAnc,
  riwayatPilihan,
  gpaResult,
  activeHistories,
  onGoToStep,
}: AncReviewGroupsProps) {
  return (
    <div className="space-y-4">
      {/* Kelompok 1: Kunjungan dan kehamilan */}
      <div className="rounded-xl border border-line bg-card p-4 space-y-2.5">
        <div className="flex items-center justify-between border-b border-line pb-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-ink">
            Kunjungan dan kehamilan
          </h3>
          <button
            type="button"
            onClick={() => onGoToStep(1)}
            className="text-xs font-semibold text-teal-700 hover:underline min-h-8 px-1 cursor-pointer"
          >
            Ubah
          </button>
        </div>
        <dl className="divide-y divide-line/60 text-xs">
          <div className="flex items-center justify-between py-2">
            <dt className="text-ink-2">Tanggal kunjungan</dt>
            <dd className="font-medium text-ink tabular-nums">
              {formValues.tanggalKunjungan ? (
                formatTanggal(formValues.tanggalKunjungan)
              ) : (
                <span className="text-ink-2">-</span>
              )}
            </dd>
          </div>
          <div className="flex items-center justify-between py-2">
            <dt className="text-ink-2">Hari Pertama Haid Terakhir (HPHT)</dt>
            <dd className="font-medium text-ink tabular-nums">
              {formValues.hpht ? (
                formatTanggal(formValues.hpht)
              ) : (
                <span className="text-ink-2">-</span>
              )}
            </dd>
          </div>
        </dl>
      </div>

      {/* Kelompok 2: Pemeriksaan fisik */}
      <AncReviewPhysical
        formValues={formValues}
        liveImt={liveImt}
        liveKategori={liveKategori}
        liveRisikoKek={liveRisikoKek}
        onEdit={() => onGoToStep(1)}
      />

      {/* Kelompok 3: Pemeriksaan kandungan */}
      <div className="rounded-xl border border-line bg-card p-4 space-y-2.5">
        <div className="flex items-center justify-between border-b border-line pb-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-ink">
            Pemeriksaan kandungan
          </h3>
          <button
            type="button"
            onClick={() => onGoToStep(2)}
            className="text-xs font-semibold text-teal-700 hover:underline min-h-8 px-1 cursor-pointer"
          >
            Ubah
          </button>
        </div>
        <dl className="divide-y divide-line/60 text-xs">
          <div className="flex items-center justify-between py-2">
            <dt className="text-ink-2">Tinggi fundus (TFU)</dt>
            <dd className="font-medium text-ink tabular-nums">
              {formValues.tinggiFundusCm ? (
                `${formValues.tinggiFundusCm} cm`
              ) : (
                <span className="text-ink-2">-</span>
              )}
            </dd>
          </div>
          <div className="flex items-center justify-between py-2">
            <dt className="text-ink-2">DJJ</dt>
            <dd className="font-medium text-ink tabular-nums">
              {formValues.djj ? (
                `${formValues.djj} per menit`
              ) : (
                <span className="text-ink-2">-</span>
              )}
            </dd>
          </div>
          <div className="flex items-center justify-between py-2">
            <dt className="text-ink-2">Status imunisasi Td</dt>
            <dd className="text-right">
              {formValues.statusTd ? (
                <div>
                  <span className="font-semibold text-ink">
                    {formatStatusTd(formValues.statusTd)}
                  </span>
                  <p className="text-[11px] text-ink-2 mt-0.5 max-w-xs text-right">
                    {getStatusTdKeterangan(formValues.statusTd)}
                  </p>
                </div>
              ) : (
                <span className="text-ink-2">-</span>
              )}
            </dd>
          </div>
        </dl>
      </div>

      {/* Kelompok 4: Riwayat kehamilan */}
      <div className="rounded-xl border border-line bg-card p-4 space-y-2.5">
        <div className="flex items-center justify-between border-b border-line pb-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-ink">
            Riwayat kehamilan
          </h3>
          <button
            type="button"
            onClick={() => onGoToStep(2)}
            className="text-xs font-semibold text-teal-700 hover:underline min-h-8 px-1 cursor-pointer"
          >
            Ubah
          </button>
        </div>
        <dl className="divide-y divide-line/60 text-xs">
          <div className="flex items-center justify-between py-2">
            <dt className="text-ink-2">Status obstetri (G P A)</dt>
            <dd className="font-medium text-ink tabular-nums">
              {isFirstAnc && riwayatPilihan === "PERTAMA"
                ? "G1 P0 A0"
                : gpaResult.formatted}
            </dd>
          </div>
          <div className="flex items-center justify-between py-2">
            <dt className="text-ink-2">Jumlah entri riwayat lampau</dt>
            <dd className="font-medium text-ink tabular-nums">
              {isFirstAnc && riwayatPilihan === "PERTAMA"
                ? "0 entri"
                : `${activeHistories.length} entri`}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
