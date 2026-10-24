"use client";

import { useFieldArray, type Control, type UseFormRegister, type FieldErrors } from "react-hook-form";
import { Plus, Trash2, Syringe } from "lucide-react";
import { DAFTAR_VAKSIN, DOSIS_OPTIONS } from "@/lib/vaksin";
import type { ImmunizationVisitInput } from "./types";

interface ImunisasiVaksinSectionProps {
  control: Control<ImmunizationVisitInput>;
  register: UseFormRegister<ImmunizationVisitInput>;
  errors: FieldErrors<ImmunizationVisitInput>;
  watchDoses: ImmunizationVisitInput["doses"];
}

export function ImunisasiVaksinSection({
  control,
  register,
  errors,
  watchDoses = [],
}: ImunisasiVaksinSectionProps) {
  const { fields, append, remove } = useFieldArray({
    control,
    name: "doses",
  });

  const handleAdd = () => {
    append({
      jenisVaksin: "",
      namaVaksinLainnya: "",
      dosisKe: null,
    });
  };

  return (
    <section className="bg-card border border-line rounded-xl p-5 space-y-4">
      <div className="flex items-center justify-between border-b border-line pb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-teal-50 flex items-center justify-center text-teal-700">
            <Syringe size={18} aria-hidden />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-ink">Vaksin yang Diberikan</h3>
            <p className="text-xs text-ink-2">
              Boleh dikosongkan bila kunjungan hanya untuk penimbangan tumbuh kembang.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-teal-700 bg-teal-50 hover:bg-teal-100/80 rounded-lg border border-teal-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-[40px]"
        >
          <Plus size={15} aria-hidden />
          <span>Tambah Vaksin</span>
        </button>
      </div>

      {fields.length === 0 ? (
        <div className="p-4 bg-sunken/60 border border-dashed border-line rounded-lg text-center">
          <p className="text-xs text-ink-2">
            Belum ada vaksin yang ditambahkan. Klik tombol &ldquo;Tambah Vaksin&rdquo; di atas untuk mencatat vaksinasi.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {fields.map((field, index) => {
            const currentSelected = watchDoses?.[index]?.jenisVaksin;
            const isLainnya = currentSelected === "Lainnya";
            const doseError = errors.doses?.[index];

            return (
              <div
                key={field.id}
                className="p-3.5 bg-sunken/40 border border-line rounded-lg space-y-2.5"
              >
                <div className="flex flex-wrap sm:flex-nowrap items-start gap-3">
                  {/* Select Vaksin */}
                  <div className="flex-1 min-w-[200px]">
                    <label
                      htmlFor={`doses.${index}.jenisVaksin`}
                      className="block text-xs font-semibold text-ink mb-1"
                    >
                      Pilih Vaksin <span className="text-danger">*</span>
                    </label>
                    <select
                      id={`doses.${index}.jenisVaksin`}
                      {...register(`doses.${index}.jenisVaksin` as const)}
                      className="w-full px-3 py-2 text-sm bg-card border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-[44px]"
                    >
                      <option value="">-- Pilih Jenis Vaksin --</option>
                      {DAFTAR_VAKSIN.map((v) => (
                        <option key={v.value} value={v.value}>
                          {v.label}
                        </option>
                      ))}
                    </select>
                    {doseError?.jenisVaksin?.message && (
                      <p className="text-xs text-danger mt-1 font-medium">
                        {doseError.jenisVaksin.message}
                      </p>
                    )}
                  </div>

                  {/* Select Dosis */}
                  <div className="w-full sm:w-44">
                    <label
                      htmlFor={`doses.${index}.dosisKe`}
                      className="block text-xs font-semibold text-ink mb-1"
                    >
                      Dosis Ke
                    </label>
                    <select
                      id={`doses.${index}.dosisKe`}
                      {...register(`doses.${index}.dosisKe` as const)}
                      className="w-full px-3 py-2 text-sm bg-card border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-[44px]"
                    >
                      <option value="">Dosis Tunggal / -</option>
                      {DOSIS_OPTIONS.map((d) => (
                        <option key={d} value={d}>
                          Dosis ke-{d}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Tombol Hapus */}
                  <div className="sm:pt-6">
                    <button
                      type="button"
                      onClick={() => remove(index)}
                      aria-label={`Hapus baris vaksin ke-${index + 1}`}
                      className="p-2.5 text-danger hover:bg-danger-bg rounded-lg border border-transparent hover:border-danger/30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger min-h-[44px] min-w-[44px] flex items-center justify-center"
                    >
                      <Trash2 size={16} aria-hidden />
                    </button>
                  </div>
                </div>

                {/* Input Teks Bebas jika memilih 'Lainnya' */}
                {isLainnya && (
                  <div className="pt-1">
                    <label
                      htmlFor={`doses.${index}.namaVaksinLainnya`}
                      className="block text-xs font-semibold text-ink mb-1"
                    >
                      Nama Vaksin Lainnya <span className="text-danger">*</span>
                    </label>
                    <input
                      id={`doses.${index}.namaVaksinLainnya`}
                      type="text"
                      placeholder="Masukkan nama vaksin..."
                      {...register(`doses.${index}.namaVaksinLainnya` as const)}
                      className="w-full max-w-md px-3 py-2 text-sm bg-card border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-[44px]"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
