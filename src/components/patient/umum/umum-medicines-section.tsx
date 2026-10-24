"use client";

import { useFieldArray } from "react-hook-form";
import type {
  Control,
  UseFormRegister,
  FieldErrors,
  UseFormSetValue,
  UseFormWatch,
} from "react-hook-form";
import { Pill, Plus } from "lucide-react";
import type { GeneralVisitInput, ActiveMedicineOption } from "./types";
import { UmumMedicineRow } from "./umum-medicine-row";

interface UmumMedicinesSectionProps {
  control: Control<GeneralVisitInput>;
  register: UseFormRegister<GeneralVisitInput>;
  setValue: UseFormSetValue<GeneralVisitInput>;
  watch: UseFormWatch<GeneralVisitInput>;
  errors: FieldErrors<GeneralVisitInput>;
  activeMedicines: ActiveMedicineOption[];
}

export function UmumMedicinesSection({
  control,
  register,
  setValue,
  watch,
  errors,
  activeMedicines,
}: UmumMedicinesSectionProps) {
  const { fields, append, remove } = useFieldArray({
    control,
    name: "medicines",
  });

  const medicinesValues = watch("medicines") || [];

  const handleAddFromStock = () => {
    const firstMed = activeMedicines[0];
    append({
      medicineId: firstMed ? firstMed.id : "",
      namaObat: firstMed ? firstMed.nama : "",
      jumlah: firstMed ? `1 ${firstMed.satuan}` : "1",
      jumlahKeluar: 1,
      aturanPakai: "",
    });
  };

  const handleAddCustom = () => {
    append({
      medicineId: "",
      namaObat: "",
      jumlah: "",
      aturanPakai: "",
    });
  };

  return (
    <section className="bg-card border border-line rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-2.5">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-teal-50 flex items-center justify-center text-teal-700">
            <Pill size={18} aria-hidden />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-ink">
              Resep / Pemberian Obat
            </h3>
            <p className="text-xs text-ink-2">
              Pemberian obat dari inventaris stok klinik atau obat lain.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleAddFromStock}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-teal-700 bg-teal-50 hover:bg-teal-100 rounded-lg border border-teal-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-9"
          >
            <Plus size={14} aria-hidden />
            <span>Tambah Obat dari Stok</span>
          </button>
        </div>
      </div>

      {fields.length === 0 ? (
        <div className="p-6 text-center border border-dashed border-line rounded-lg bg-sunken/20 space-y-2">
          <p className="text-xs text-ink-2">
            Belum ada obat yang diresepkan pada kunjungan ini.
          </p>
          <div className="flex items-center justify-center gap-4 pt-1">
            <button
              type="button"
              onClick={handleAddFromStock}
              className="text-xs font-semibold text-teal-700 hover:underline"
            >
              + Tambah dari Stok
            </button>
            <span className="text-line-strong">•</span>
            <button
              type="button"
              onClick={handleAddCustom}
              className="text-xs font-medium text-ink-2 hover:text-ink hover:underline"
            >
              Tambah obat lain (tidak mengurangi stok)
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {fields.map((field, idx) => (
            <UmumMedicineRow
              key={field.id}
              index={idx}
              register={register}
              setValue={setValue}
              currentMedRow={medicinesValues[idx]}
              activeMedicines={activeMedicines}
              errors={errors}
              onRemove={remove}
            />
          ))}

          <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleAddFromStock}
              className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"
            >
              <Plus size={14} aria-hidden />
              <span>Tambah Obat dari Stok</span>
            </button>
            <button
              type="button"
              onClick={handleAddCustom}
              className="text-xs text-ink-2 hover:text-ink hover:underline font-medium"
            >
              Tambah obat lain (tidak mengurangi stok)
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
