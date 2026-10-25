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
  onScrollToMedicines?: () => void;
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
  onScrollToMedicines,
}: AncReviewGroupsProps) {
  const medicines = formValues.medicines || [];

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

      {/* Kelompok 5: Obat yang diberikan */}
      <div className="rounded-xl border border-line bg-card p-4 space-y-2.5">
        <div className="flex items-center justify-between border-b border-line pb-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-ink">
            Obat yang diberikan
          </h3>
          {onScrollToMedicines && (
            <button
              type="button"
              onClick={onScrollToMedicines}
              className="text-xs font-semibold text-teal-700 hover:underline min-h-8 px-1 cursor-pointer"
            >
              Ubah
            </button>
          )}
        </div>
        {medicines.length === 0 ? (
          <p className="text-xs text-ink-2 py-1">Tidak ada obat yang diberikan</p>
        ) : (
          <div className="divide-y divide-line/60 text-xs">
            {medicines.map((med, idx) => {
              const isStock = Boolean(med.medicineId);
              return (
                <div key={idx} className="flex items-center justify-between py-2 gap-3">
                  <div className="min-w-0">
                    <span className="font-medium text-ink">{med.namaObat}</span>
                    {!isStock && (
                      <span className="ml-1.5 text-[11px] text-ink-2 font-normal">
                        (tidak mengurangi stok)
                      </span>
                    )}
                    {med.aturanPakai && (
                      <p className="text-[11px] text-ink-2 mt-0.5">{med.aturanPakai}</p>
                    )}
                  </div>
                  <div className="text-right font-medium text-ink shrink-0 tabular-nums">
                    {med.jumlah || `${med.jumlahKeluar ?? 1}`}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
