"use client";

import React from "react";
import type { UseFormSetValue } from "react-hook-form";
import type { AncVisitInput } from "@/lib/validation/anc";
import { Button } from "@/components/ui/Button";
import { DaftarObatDiberikan } from "@/components/obat-diberikan/daftar-obat-diberikan";
import type { ActiveMedicineOption, PrescribedMedicineItem } from "@/components/obat-diberikan/types";

interface AncStep3Props {
  setValue: UseFormSetValue<AncVisitInput>;
  formValues: Partial<AncVisitInput>;
  activeMedicines?: ActiveMedicineOption[];
  frequentMedicineIds?: string[];
  stockWarnings?: Record<number, string>;
  onNext: () => void;
  onBack: () => void;
}

export function AncStep3({
  setValue,
  formValues,
  activeMedicines = [],
  frequentMedicineIds = [],
  stockWarnings = {},
  onNext,
  onBack,
}: AncStep3Props) {
  const medicines = formValues.medicines || [];
  const hasMedicines = medicines.length > 0;

  const handleChangeMedicines = (newMeds: PrescribedMedicineItem[]) => {
    setValue("medicines", newMeds, {
      shouldValidate: true,
      shouldDirty: true,
    });
  };

  return (
    <div className="bg-card border border-line rounded-lg p-5 sm:p-6 space-y-6">
      <DaftarObatDiberikan
        items={medicines}
        onChange={handleChangeMedicines}
        activeMedicines={activeMedicines}
        frequentMedicineIds={frequentMedicineIds}
        stockWarnings={stockWarnings}
        title="Obat yang diberikan (opsional)"
        subtitle="Pemberian obat dari inventaris stok klinik atau obat lain. Kosongkan bila tidak ada obat yang diberikan."
      />

      <div className="flex items-center justify-between pt-4 border-t border-line">
        <Button type="button" variant="secondary" onClick={onBack}>
          Kembali
        </Button>
        <Button type="button" variant="primary" onClick={onNext}>
          {hasMedicines ? "Lanjut" : "Lanjut tanpa obat"}
        </Button>
      </div>
    </div>
  );
}
