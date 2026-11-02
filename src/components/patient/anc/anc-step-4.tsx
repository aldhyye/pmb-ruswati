"use client";

import React from "react";
import type { UseFormRegister } from "react-hook-form";
import type { AncVisitInput } from "@/lib/validation/anc";
import { Button } from "@/components/ui/Button";
import { formatTanggal } from "@/lib/format";
import { formatStatusTd } from "@/lib/td";
import type { hitungGpa } from "@/lib/gpa";
import type { PregnancyHistoryRecordItem } from "@/app/bidan/pasien/[id]/riwayat-kehamilan/actions";
import type { CalculatedResults } from "./anc-auto-results-card";

interface AncStep4Props {
  register: UseFormRegister<AncVisitInput>;
  formValues: Partial<AncVisitInput>;
  calculatedResults: CalculatedResults | null;
  liveImt: number | null;
  liveKategori: string | null;
  liveRisikoKek: boolean;
  isFirstAnc: boolean;
  riwayatPilihan: "" | "PERTAMA" | "ADA_RIWAYAT";
  gpaResult: ReturnType<typeof hitungGpa>;
  activeHistories: PregnancyHistoryRecordItem[];
  isPending: boolean;
  onGoToStep: (step: 1 | 2 | 3) => void;
  onBack: () => void;
  isEditMode?: boolean;
  alasanKoreksi?: string;
  onAlasanKoreksiChange?: (v: string) => void;
}

export function AncStep4({
  register,
  formValues,
  calculatedResults,
  liveImt,
  liveKategori,
  liveRisikoKek,
  isFirstAnc,
  riwayatPilihan,
  gpaResult,
  activeHistories,
  isPending,
  onGoToStep,
  onBack,
  isEditMode = false,
  alasanKoreksi = "",
  onAlasanKoreksiChange,
}: AncStep4Props) {
  const medicines = formValues.medicines || [];

  return (
    <div className="bg-card border border-line rounded-lg p-5 sm:p-6 space-y-6">
      {/* Satu Baris Atas Ringkas: Usia Kehamilan & HPL */}
      <div className="py-2.5 px-3.5 bg-sunken/50 rounded-lg border border-line text-sm font-semibold text-ink flex items-center justify-between flex-wrap gap-2">
        <span>
          Usia kehamilan{" "}
          <strong className="text-teal-700">
            {calculatedResults
              ? `${calculatedResults.usia.minggu} minggu ${calculatedResults.usia.hari} hari`
              : "-"}
          </strong>
        </span>
        <span className="text-line-strong hidden sm:inline">·</span>
        <span>
          HPL{" "}
          <strong className="text-teal-700">
            {calculatedResults ? calculatedResults.hplText : "-"}
          </strong>
        </span>
      </div>

      {/* Tiga Kelompok Ringkas */}
      <div className="space-y-6">
        {/* Kelompok 1: Pemeriksaan Fisik */}
        <div className="space-y-2">
          <div className="flex items-center justify-between border-b border-line pb-1.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink">
              Pemeriksaan Fisik
            </h3>
            <button
              type="button"
              onClick={() => onGoToStep(1)}
              className="text-xs font-semibold text-teal-700 hover:text-teal-800 underline"
            >
              Ubah
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8">
            <div className="h-9 min-h-11 flex items-center justify-between text-xs border-b border-line/60">
              <span className="text-ink-2">Tanggal kunjungan</span>
              <span className="font-medium text-ink tabular-nums">
                {formValues.tanggalKunjungan
                  ? formatTanggal(formValues.tanggalKunjungan)
                  : "-"}
              </span>
            </div>
            <div className="h-9 min-h-11 flex items-center justify-between text-xs border-b border-line/60">
              <span className="text-ink-2">Tekanan darah</span>
              <span className="font-medium text-ink tabular-nums">
                {formValues.sistolik && formValues.diastolik
                  ? `${formValues.sistolik}/${formValues.diastolik} mmHg`
                  : "-"}
              </span>
            </div>
            <div className="h-9 min-h-11 flex items-center justify-between text-xs border-b border-line/60">
              <span className="text-ink-2">Berat & tinggi badan</span>
              <span className="font-medium text-ink tabular-nums">
                {formValues.beratBadanKg || "-"} kg / {formValues.tinggiBadanCm || "-"} cm
              </span>
            </div>
            <div className="h-9 min-h-11 flex items-center justify-between text-xs border-b border-line/60">
              <span className="text-ink-2">IMT</span>
              <span className="font-medium text-ink tabular-nums">
                {liveImt !== null ? liveImt.toFixed(1).replace(".", ",") : "-"}{" "}
                ({liveKategori || "-"})
              </span>
            </div>
            <div className="h-9 min-h-11 flex items-center justify-between text-xs border-b border-line/60">
              <span className="text-ink-2">LiLA</span>
              <span className="font-medium text-ink tabular-nums">
                {formValues.lilaCm ? `${formValues.lilaCm} cm` : "-"}
              </span>
            </div>
            <div className="h-9 min-h-11 flex items-center justify-between text-xs border-b border-line/60">
              <span className="text-ink-2">Keluhan</span>
              <span className="font-medium text-ink truncate max-w-48 text-right">
                {formValues.keluhan || "-"}
              </span>
            </div>
            {liveRisikoKek && (
              <div className="h-9 min-h-11 flex items-center justify-between text-xs border-b border-line/60 col-span-full">
                <span className="text-danger font-semibold">Diagnosis: Risiko KEK</span>
                <span className="text-danger font-semibold">Ya (LiLA &lt; 23,5 cm)</span>
              </div>
            )}
          </div>
        </div>

        {/* Kelompok 2: Kehamilan */}
        <div className="space-y-2">
          <div className="flex items-center justify-between border-b border-line pb-1.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink">
              Kehamilan
            </h3>
            <button
              type="button"
              onClick={() => onGoToStep(2)}
              className="text-xs font-semibold text-teal-700 hover:text-teal-800 underline"
            >
              Ubah
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8">
            <div className="h-9 min-h-11 flex items-center justify-between text-xs border-b border-line/60">
              <span className="text-ink-2">HPHT</span>
              <span className="font-medium text-ink tabular-nums">
                {formValues.hpht ? formatTanggal(formValues.hpht) : "-"}
              </span>
            </div>
            <div className="h-9 min-h-11 flex items-center justify-between text-xs border-b border-line/60">
              <span className="text-ink-2">Tinggi fundus (TFU)</span>
              <span className="font-medium text-ink tabular-nums">
                {formValues.tinggiFundusCm ? `${formValues.tinggiFundusCm} cm` : "-"}
              </span>
            </div>
            <div className="h-9 min-h-11 flex items-center justify-between text-xs border-b border-line/60">
              <span className="text-ink-2">DJJ</span>
              <span className="font-medium text-ink tabular-nums">
                {formValues.djj ? `${formValues.djj} dpm` : "-"}
              </span>
            </div>
            <div className="h-9 min-h-11 flex items-center justify-between text-xs border-b border-line/60">
              <span className="text-ink-2">Status imunisasi Td</span>
              <span className="font-medium text-ink tabular-nums">
                {formValues.statusTd ? formatStatusTd(formValues.statusTd) : "-"}
              </span>
            </div>
            <div className="h-9 min-h-11 flex items-center justify-between text-xs border-b border-line/60">
              <span className="text-ink-2">Status obstetri (G P A)</span>
              <span className="font-medium text-ink tabular-nums">
                {isFirstAnc && riwayatPilihan === "PERTAMA"
                  ? "G1 P0 A0"
                  : gpaResult.formatted}
              </span>
            </div>
            <div className="h-9 min-h-11 flex items-center justify-between text-xs border-b border-line/60">
              <span className="text-ink-2">Riwayat lampau</span>
              <span className="font-medium text-ink tabular-nums">
                {isFirstAnc && riwayatPilihan === "PERTAMA"
                  ? "0 entri"
                  : `${activeHistories.length} entri`}
              </span>
            </div>
          </div>
        </div>

        {/* Kelompok 3: Obat */}
        <div className="space-y-2">
          <div className="flex items-center justify-between border-b border-line pb-1.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink">
              Obat
            </h3>
            <button
              type="button"
              onClick={() => onGoToStep(3)}
              className="text-xs font-semibold text-teal-700 hover:text-teal-800 underline"
            >
              Ubah
            </button>
          </div>
          {medicines.length === 0 ? (
            <p className="text-xs text-ink-2 py-2">Tidak ada obat yang diberikan</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8">
              {medicines.map((med, idx) => (
                <div
                  key={idx}
                  className="h-9 min-h-11 flex items-center justify-between text-xs border-b border-line/60"
                >
                  <span className="font-semibold text-ink truncate mr-2">
                    {med.namaObat}{" "}
                    {!med.medicineId && (
                      <span className="text-xs font-normal text-ink-2">
                        (obat lain)
                      </span>
                    )}
                  </span>
                  <span className="text-ink-2 tabular-nums shrink-0">
                    {med.jumlah || `${med.jumlahKeluar ?? 1}`}{" "}
                    {med.aturanPakai ? `(${med.aturanPakai})` : ""}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Kolom Catatan Bidan */}
      <div className="space-y-1.5 pt-2">
        <label htmlFor="catatan-bidan" className="block text-xs font-semibold text-ink">
          Catatan bidan (opsional)
        </label>
        <textarea
          id="catatan-bidan"
          {...register("catatan")}
          rows={3}
          placeholder="Catatan kondisi pasien atau instruksi tindak lanjut..."
          className="w-full p-3 bg-card border border-line rounded-lg text-sm text-ink placeholder:text-ink-2/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
        />
      </div>

      {isEditMode && (
        <div className="space-y-1.5 pt-2">
          <label htmlFor="alasan-koreksi-anc" className="block text-xs font-semibold text-ink">
            Alasan koreksi (opsional)
          </label>
          <input
            id="alasan-koreksi-anc"
            type="text"
            value={alasanKoreksi}
            onChange={(e) => onAlasanKoreksiChange?.(e.target.value)}
            placeholder="Contoh: Salah ketik tekanan darah atau obat"
            maxLength={200}
            className="w-full h-11 px-3 bg-card border border-line rounded-lg text-sm text-ink placeholder:text-ink-2/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
          />
        </div>
      )}

      {/* Tombol Aksi */}
      <div className="flex items-center justify-between pt-4 border-t border-line">
        <Button
          type="button"
          variant="secondary"
          onClick={onBack}
          disabled={isPending}
        >
          Kembali
        </Button>
        <Button
          type="submit"
          variant="primary"
          disabled={isPending}
          className="min-w-44"
        >
          {isPending ? "Menyimpan..." : isEditMode ? "Simpan Perubahan" : "Simpan Kunjungan"}
        </Button>
      </div>
    </div>
  );
}
