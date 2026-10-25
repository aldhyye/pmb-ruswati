"use client";

import { useFieldArray } from "react-hook-form";
import type {
  Control,
  UseFormSetValue,
  UseFormWatch,
} from "react-hook-form";
import type { GeneralVisitInput } from "./types";
import type { ActiveMedicineOption } from "@/components/obat-diberikan/types";
import { DaftarObatDiberikan } from "@/components/obat-diberikan/daftar-obat-diberikan";

interface UmumMedicinesSectionProps {
  control: Control<GeneralVisitInput>;
  setValue: UseFormSetValue<GeneralVisitInput>;
  watch: UseFormWatch<GeneralVisitInput>;
  activeMedicines: ActiveMedicineOption[];
  frequentMedicineIds?: string[];
}

export function UmumMedicinesSection({
  control,
  setValue,
  watch,
  activeMedicines,
  frequentMedicineIds = [],
}: UmumMedicinesSectionProps) {
  const { replace } = useFieldArray({
    control,
    name: "medicines",
  });

  const medicines = watch("medicines") || [];

  return (
    <DaftarObatDiberikan
      items={medicines}
      onChange={(items) => {
        replace(items);
        setValue("medicines", items, { shouldValidate: true, shouldDirty: true });
      }}
      activeMedicines={activeMedicines}
      frequentMedicineIds={frequentMedicineIds}
      title="Resep / Pemberian Obat"
      subtitle="Pemberian obat dari inventaris stok klinik atau obat lain."
    />
  );
}
