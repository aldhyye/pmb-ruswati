"use client";

import { forwardRef } from "react";
import { useFieldArray } from "react-hook-form";
import type {
  Control,
  UseFormSetValue,
  UseFormWatch,
} from "react-hook-form";
import type { GeneralVisitInput } from "./types";
import type { ActiveMedicineOption } from "@/components/obat-diberikan/types";
import {
  DaftarObatDiberikan,
  type DaftarObatDiberikanRef,
} from "@/components/obat-diberikan/daftar-obat-diberikan";

interface UmumMedicinesSectionProps {
  control: Control<GeneralVisitInput>;
  setValue: UseFormSetValue<GeneralVisitInput>;
  watch: UseFormWatch<GeneralVisitInput>;
  activeMedicines: ActiveMedicineOption[];
  frequentMedicineIds?: string[];
  itemErrors?: Record<number, string[]>;
}

export const UmumMedicinesSection = forwardRef<
  DaftarObatDiberikanRef,
  UmumMedicinesSectionProps
>(function UmumMedicinesSection(
  {
    control,
    setValue,
    watch,
    activeMedicines,
    frequentMedicineIds = [],
    itemErrors = {},
  }: UmumMedicinesSectionProps,
  ref,
) {
  const { replace } = useFieldArray({
    control,
    name: "medicines",
  });

  const medicines = watch("medicines") || [];

  return (
    <DaftarObatDiberikan
      ref={ref}
      items={medicines}
      onChange={(items) => {
        replace(items);
        setValue("medicines", items, { shouldValidate: true, shouldDirty: true });
      }}
      activeMedicines={activeMedicines}
      frequentMedicineIds={frequentMedicineIds}
      itemErrors={itemErrors}
      title="Obat yang diberikan"
      isOptional
    />
  );
});
