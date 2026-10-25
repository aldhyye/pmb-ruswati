import React from "react";
import type { UseFormRegister, UseFormSetValue } from "react-hook-form";
import type { AncVisitInput } from "@/lib/validation/anc";
import { Button } from "@/components/ui/Button";
import { ValueTile } from "@/components/ui/ValueTile";
import { ArrowLeft, Baby, Calendar } from "lucide-react";
import type { hitungGpa } from "@/lib/gpa";
import type { PregnancyHistoryRecordItem } from "@/app/bidan/pasien/[id]/riwayat-kehamilan/actions";
import { AncReviewGroups } from "./anc-review-groups";
import type { CalculatedResults } from "./anc-auto-results-card";
import { DaftarObatDiberikan } from "@/components/obat-diberikan/daftar-obat-diberikan";
import type { ActiveMedicineOption } from "@/components/obat-diberikan/types";

interface AncStep3Props {
  register: UseFormRegister<AncVisitInput>;
  setValue: UseFormSetValue<AncVisitInput>;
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
  activeMedicines?: ActiveMedicineOption[];
  frequentMedicineIds?: string[];
  stockWarnings?: Record<number, string>;
  onGoToStep: (step: 1 | 2) => void;
  onBack: () => void;
}

export function AncStep3({
  register,
  setValue,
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
  activeMedicines = [],
  frequentMedicineIds = [],
  stockWarnings = {},
  onGoToStep,
  onBack,
}: AncStep3Props) {
  const medicines = formValues.medicines || [];

  const handleScrollToMedicines = () => {
    const el = document.getElementById("bagian-obat-anc");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div className="bg-card border border-line rounded-lg p-5 sm:p-6 space-y-6">
      {/* (a) Bagian Obat yang Diberikan (jika ada) */}
      <div id="bagian-obat-anc" className="scroll-mt-4">
        <DaftarObatDiberikan
          items={medicines}
          onChange={(newMeds) => {
            setValue("medicines", newMeds, {
              shouldValidate: true,
              shouldDirty: true,
            });
          }}
          activeMedicines={activeMedicines}
          frequentMedicineIds={frequentMedicineIds}
          stockWarnings={stockWarnings}
          title="Obat yang diberikan (jika ada)"
          subtitle="Pemberian obat dari inventaris stok klinik atau obat lain. Kosongkan jika tidak ada."
        />
      </div>

      {/* Garis pemisah tipis antar bagian */}
      <hr className="border-line" />

      {/* (b) Bagian Ringkasan */}
      <div className="space-y-6">
        <div>
          <h2 className="text-sm font-semibold text-ink">Ringkasan</h2>
          <p className="text-xs text-ink-2">
            Periksa kembali data pemeriksaan dan obat sebelum menyimpan kunjungan.
          </p>
        </div>

        {/* Puncak Ringkasan: dua angka besar Usia kehamilan dan HPL */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
          <ValueTile
            label="Usia Kehamilan"
            value={calculatedResults ? calculatedResults.usia.minggu : "-"}
            unit={calculatedResults ? "minggu" : undefined}
            subtext={
              calculatedResults
                ? `${calculatedResults.usia.hari} hari (${calculatedResults.usiaText})`
                : undefined
            }
            icon={<Baby size={18} />}
          />
          <ValueTile
            label="Hari Perkiraan Lahir (HPL)"
            value={calculatedResults ? calculatedResults.hplText : "-"}
            icon={<Calendar size={18} />}
          />
        </div>

        {/* Kelompok baris ringkasan */}
        <AncReviewGroups
          formValues={formValues}
          liveImt={liveImt}
          liveKategori={liveKategori}
          liveRisikoKek={liveRisikoKek}
          isFirstAnc={isFirstAnc}
          riwayatPilihan={riwayatPilihan}
          gpaResult={gpaResult}
          activeHistories={activeHistories}
          onGoToStep={onGoToStep}
          onScrollToMedicines={handleScrollToMedicines}
        />

        {/* Kolom Catatan Bidan & Tindakan */}
        <div className="pt-4 border-t border-line space-y-4">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="anc-catatan"
              className="text-sm font-medium text-ink leading-tight"
            >
              Catatan bidan (opsional)
            </label>
            <textarea
              id="anc-catatan"
              rows={3}
              placeholder="Catatan khusus kondisi ibu atau anjuran kontrol kembali"
              className="w-full px-3 py-2 text-sm text-ink bg-white border border-line rounded-lg placeholder:text-line-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 transition-colors"
              {...register("catatan")}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="anc-tindakan"
              className="text-sm font-medium text-ink leading-tight"
            >
              Tindakan & konseling (opsional)
            </label>
            <textarea
              id="anc-tindakan"
              rows={2}
              placeholder="Contoh: Pemberian vitamin penambah darah (Fe), edukasi gizi seimbang"
              className="w-full px-3 py-2 text-sm text-ink bg-white border border-line rounded-lg placeholder:text-line-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 transition-colors"
              {...register("tindakan")}
            />
          </div>
        </div>
      </div>

      {/* Tombol Navigasi Langkah 3 / Simpan: menempel di bawah layar pada HP */}
      <div className="sticky bottom-0 bg-card border-t border-line -mx-5 -mb-5 sm:static sm:mx-0 sm:mb-0 sm:border-0 p-4 sm:p-0 sm:pt-6 sm:border-t sm:border-line pb-[calc(1rem+env(safe-area-inset-bottom))] sm:pb-0 flex items-center justify-between z-10">
        <Button
          type="button"
          variant="ghost"
          onClick={onBack}
          disabled={isPending}
          className="min-h-12 px-4 text-xs font-semibold"
        >
          <ArrowLeft size={16} className="mr-1.5" aria-hidden />
          <span>Kembali</span>
        </Button>

        <Button
          id="simpan-anc-btn"
          type="submit"
          variant="primary"
          disabled={isPending}
          aria-busy={isPending}
          className="min-h-12 w-auto"
        >
          {isPending ? "Menyimpan pemeriksaan…" : "Simpan kunjungan"}
        </Button>
      </div>
    </div>
  );
}
