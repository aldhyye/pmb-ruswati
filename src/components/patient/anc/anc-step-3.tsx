"use client";

import React, { useRef } from "react";
import type { UseFormSetValue } from "react-hook-form";
import type { AncVisitInput } from "@/lib/validation/anc";
import { Button } from "@/components/ui/Button";
import {
  DaftarObatDiberikan,
  type DaftarObatDiberikanRef,
} from "@/components/obat-diberikan/daftar-obat-diberikan";
import type { ActiveMedicineOption, PrescribedMedicineItem } from "@/components/obat-diberikan/types";

interface AncStep3Props {
  setValue: UseFormSetValue<AncVisitInput>;
  formValues: Partial<AncVisitInput>;
  activeMedicines?: ActiveMedicineOption[];
  frequentMedicineIds?: string[];
  stockWarnings?: Record<number, string>;
  itemErrors?: Record<number, string[]>;
  onNext: () => void;
  onBack: () => void;
}

export function AncStep3({
  setValue,
  formValues,
  activeMedicines = [],
  frequentMedicineIds = [],
  stockWarnings = {},
  itemErrors = {},
  onNext,
  onBack,
}: AncStep3Props) {
  const daftarObatRef = useRef<DaftarObatDiberikanRef>(null);
  const medicines = formValues.medicines || [];
  const hasMedicines = medicines.length > 0;

  const handleChangeMedicines = (newMeds: PrescribedMedicineItem[]) => {
    setValue("medicines", newMeds, {
      shouldValidate: true,
      shouldDirty: true,
    });
  };

  const handleNext = () => {
    if (daftarObatRef.current && !daftarObatRef.current.validateCanProceed()) {
      return;
    }
    onNext();
  };

  return (
    <div className="space-y-6">
      <DaftarObatDiberikan
        ref={daftarObatRef}
        items={medicines}
        onChange={handleChangeMedicines}
        activeMedicines={activeMedicines}
        frequentMedicineIds={frequentMedicineIds}
        stockWarnings={stockWarnings}
        itemErrors={itemErrors}
        title="Obat yang diberikan"
        isOptional
      />

      <div className="flex items-center justify-between pt-4 border-t border-line">
        <Button type="button" variant="secondary" onClick={onBack}>
          Kembali
        </Button>
        <Button type="button" variant="primary" onClick={handleNext}>
          {hasMedicines ? "Lanjut" : "Lanjut tanpa obat"}
        </Button>
      </div>
    </div>
  );
}
