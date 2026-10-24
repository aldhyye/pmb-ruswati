"use client";

import { useFieldArray, type Control, type UseFormRegister, type FieldErrors } from "react-hook-form";
import { Pill, Plus, Trash2, Stethoscope, FileEdit } from "lucide-react";
import type { GeneralVisitInput } from "./types";

interface UmumDiagnosisMedicineSectionProps {
  control: Control<GeneralVisitInput>;
  register: UseFormRegister<GeneralVisitInput>;
  errors: FieldErrors<GeneralVisitInput>;
}

export function UmumDiagnosisMedicineSection({
  control,
  register,
  errors,
}: UmumDiagnosisMedicineSectionProps) {
  const { fields, append, remove } = useFieldArray({
    control,
    name: "medicines",
  });

  const handleAddMedicine = () => {
    append({
      namaObat: "",
      jumlah: "",
      aturanPakai: "",
    });
  };

  return (
    <section className="bg-card border border-line rounded-xl p-5 space-y-6">
      {/* Diagnosis & Tindakan */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 border-b border-line pb-2.5">
          <div className="w-8 h-8 rounded-lg bg-teal-50 flex items-center justify-center text-teal-700">
            <Stethoscope size={18} aria-hidden />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-ink">Diagnosis & Tindakan Medis</h3>
            <p className="text-xs text-ink-2">
              Penetapan diagnosis dan tindakan / terapi yang diberikan oleh bidan.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="diagnosis" className="block text-xs font-semibold text-ink mb-1.5">
              Diagnosis (Opsional)
            </label>
            <textarea
              id="diagnosis"
              rows={2}
              placeholder="mis. ISPA ringan, Gastritis, Mialgia..."
              {...register("diagnosis")}
              className="w-full px-3 py-2 text-sm bg-paper border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 resize-none min-h-16"
            />
          </div>

          <div>
            <label htmlFor="tindakan" className="block text-xs font-semibold text-ink mb-1.5">
              Tindakan / Terapi (Opsional)
            </label>
            <textarea
              id="tindakan"
              rows={2}
              placeholder="mis. Edukasi hidrasi, kompres hangat, nebulizer..."
              {...register("tindakan")}
              className="w-full px-3 py-2 text-sm bg-paper border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 resize-none min-h-16"
            />
          </div>
        </div>
      </div>

      {/* Obat yang Diberikan */}
      <div className="space-y-4 pt-2 border-t border-line">
        <div className="flex items-center justify-between border-b border-line pb-2.5">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-teal-50 flex items-center justify-center text-teal-700">
              <Pill size={18} aria-hidden />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-ink">Obat yang Diberikan</h3>
              <p className="text-xs text-ink-2">
                Daftar obat, jumlah, dan petunjuk pemakaian obat untuk pasien.
              </p>
              <p className="text-[11px] text-ink-2 mt-0.5">
                Pencatatan obat sementara berupa teks. Pengurangan stok otomatis menyusul setelah modul inventaris obat.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleAddMedicine}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-teal-700 bg-teal-50 hover:bg-teal-100/80 rounded-lg border border-teal-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-10"
          >
            <Plus size={15} aria-hidden />
            <span>Tambah Obat</span>
          </button>
        </div>

        {fields.length === 0 ? (
          <div className="p-4 bg-sunken/60 border border-dashed border-line rounded-lg text-center">
            <p className="text-xs text-ink-2">
              Belum ada obat yang dicatat. Klik &ldquo;Tambah Obat&rdquo; jika memberikan obat.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {fields.map((field, index) => {
              const medError = errors.medicines?.[index];
              return (
                <div
                  key={field.id}
                  className="p-3.5 bg-sunken/40 border border-line rounded-lg flex flex-wrap sm:flex-nowrap items-start gap-3"
                >
                  <div className="flex-1 min-w-45">
                    <label
                      htmlFor={`medicines.${index}.namaObat`}
                      className="block text-xs font-semibold text-ink mb-1"
                    >
                      Nama Obat <span className="text-danger">*</span>
                    </label>
                    <input
                      id={`medicines.${index}.namaObat`}
                      type="text"
                      placeholder="mis. Paracetamol 500mg"
                      {...register(`medicines.${index}.namaObat` as const)}
                      className="w-full px-3 py-2 text-sm bg-card border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-11"
                    />
                    {medError?.namaObat?.message && (
                      <p className="text-xs text-danger mt-1 font-medium">
                        {medError.namaObat.message}
                      </p>
                    )}
                  </div>

                  <div className="w-full sm:w-36">
                    <label
                      htmlFor={`medicines.${index}.jumlah`}
                      className="block text-xs font-semibold text-ink mb-1"
                    >
                      Jumlah
                    </label>
                    <input
                      id={`medicines.${index}.jumlah`}
                      type="text"
                      placeholder="mis. 10 tablet"
                      {...register(`medicines.${index}.jumlah` as const)}
                      className="w-full px-3 py-2 text-sm bg-card border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-11"
                    />
                  </div>

                  <div className="w-full sm:w-44">
                    <label
                      htmlFor={`medicines.${index}.aturanPakai`}
                      className="block text-xs font-semibold text-ink mb-1"
                    >
                      Aturan Pakai
                    </label>
                    <input
                      id={`medicines.${index}.aturanPakai`}
                      type="text"
                      placeholder="mis. 3x1 tablet sesudah makan"
                      {...register(`medicines.${index}.aturanPakai` as const)}
                      className="w-full px-3 py-2 text-sm bg-card border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-11"
                    />
                  </div>

                  <div className="sm:pt-6">
                    <button
                      type="button"
                      onClick={() => remove(index)}
                      aria-label={`Hapus obat baris ke-${index + 1}`}
                      className="p-2.5 text-danger hover:bg-danger-bg rounded-lg border border-transparent hover:border-danger/30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger min-h-11 min-w-11 flex items-center justify-center"
                    >
                      <Trash2 size={16} aria-hidden />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Catatan Tambahan */}
      <div className="space-y-2 pt-2 border-t border-line">
        <div className="flex items-center gap-1.5">
          <FileEdit size={16} className="text-teal-700" aria-hidden />
          <label htmlFor="catatan" className="text-xs font-semibold text-ink">
            Catatan Tambahan (Opsional)
          </label>
        </div>
        <textarea
          id="catatan"
          rows={2}
          placeholder="mis. Pasien dianjurkan kontrol kembali bila keluhan memberat dalam 3 hari..."
          {...register("catatan")}
          className="w-full px-3 py-2 text-sm bg-paper border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 resize-none min-h-16"
        />
      </div>
    </section>
  );
}
