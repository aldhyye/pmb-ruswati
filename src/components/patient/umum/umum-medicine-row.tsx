"use client";

import type {
  UseFormRegister,
  FieldErrors,
  UseFormSetValue,
} from "react-hook-form";
import { Trash2, AlertCircle } from "lucide-react";
import type { GeneralVisitInput, ActiveMedicineOption } from "./types";

interface UmumMedicineRowProps {
  index: number;
  register: UseFormRegister<GeneralVisitInput>;
  setValue: UseFormSetValue<GeneralVisitInput>;
  currentMedRow: GeneralVisitInput["medicines"][number];
  activeMedicines: ActiveMedicineOption[];
  errors: FieldErrors<GeneralVisitInput>;
  onRemove: (index: number) => void;
}

export function UmumMedicineRow({
  index,
  register,
  setValue,
  currentMedRow,
  activeMedicines,
  errors,
  onRemove,
}: UmumMedicineRowProps) {
  const isFromStock = Boolean(currentMedRow?.medicineId);
  const selectedMed = activeMedicines.find(
    (m) => m.id === currentMedRow?.medicineId,
  );
  const medError = errors.medicines?.[index];

  return (
    <div className="p-3.5 bg-sunken/40 border border-line rounded-lg space-y-3">
      <div className="flex flex-wrap sm:flex-nowrap items-start gap-3">
        {/* Kolom Pilihan Obat atau Input Nama */}
        <div className="flex-1 min-w-56">
          <div className="flex items-center justify-between mb-1">
            <label
              htmlFor={`medicines.${index}.namaObat`}
              className="text-xs font-semibold text-ink"
            >
              {isFromStock ? "Pilih Obat (Stok)" : "Nama Obat Bebas"}{" "}
              <span className="text-danger">*</span>
            </label>
            {!isFromStock && (
              <span className="text-[11px] text-ink-2 font-normal">
                Tidak mengurangi stok
              </span>
            )}
          </div>

          {isFromStock ? (
            <div>
              <select
                id={`medicines.${index}.namaObat`}
                value={currentMedRow?.medicineId ?? ""}
                onChange={(e) => {
                  const chosenId = e.target.value;
                  const chosen = activeMedicines.find((m) => m.id === chosenId);
                  if (chosen) {
                    setValue(`medicines.${index}.medicineId`, chosen.id);
                    setValue(`medicines.${index}.namaObat`, chosen.nama);
                    setValue(`medicines.${index}.jumlah`, `1 ${chosen.satuan}`);
                  }
                }}
                className="w-full px-3 py-2 text-sm bg-card border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-11"
              >
                <option value="" disabled>
                  -- Pilih Obat Aktif --
                </option>
                {activeMedicines.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nama} (Stok: {m.stokTersedia} {m.satuan})
                  </option>
                ))}
              </select>

              {selectedMed && (
                <p className="text-xs text-teal-800 font-medium mt-1">
                  Stok tersedia:{" "}
                  <span className="font-semibold tabular-nums">
                    {selectedMed.stokTersedia} {selectedMed.satuan}
                  </span>
                </p>
              )}
            </div>
          ) : (
            <div>
              <input
                id={`medicines.${index}.namaObat`}
                type="text"
                placeholder="mis. Paracetamol Syrup / Obat resep luar"
                {...register(`medicines.${index}.namaObat` as const)}
                className="w-full px-3 py-2 text-sm bg-card border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-11"
              />
              <p className="text-[11px] text-ink-2 mt-1">
                Tidak tercatat di stok. Stok tidak berkurang.
              </p>
            </div>
          )}

          {medError?.namaObat?.message && (
            <p className="text-xs text-danger mt-1 font-medium flex items-center gap-1">
              <AlertCircle size={13} aria-hidden />
              <span>{medError.namaObat.message}</span>
            </p>
          )}
        </div>

        {/* Kolom Jumlah */}
        <div className="w-full sm:w-36">
          <label
            htmlFor={`medicines.${index}.jumlah`}
            className="block text-xs font-semibold text-ink mb-1"
          >
            Jumlah <span className="text-danger">*</span>
          </label>
          {isFromStock ? (
            <div>
              <div className="relative flex items-center">
                <input
                  id={`medicines.${index}.jumlahKeluar`}
                  type="number"
                  min={1}
                  max={selectedMed?.stokTersedia}
                  placeholder="1"
                  {...register(`medicines.${index}.jumlahKeluar` as const, {
                    valueAsNumber: true,
                    onChange: (e) => {
                      const val = e.target.value;
                      if (selectedMed) {
                        setValue(
                          `medicines.${index}.jumlah`,
                          `${val} ${selectedMed.satuan}`,
                        );
                      }
                    },
                  })}
                  className="w-full px-3 py-2 text-sm bg-card border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-11 tabular-nums"
                />
                {selectedMed && (
                  <span className="absolute right-2.5 text-xs text-ink-2 pointer-events-none">
                    {selectedMed.satuan}
                  </span>
                )}
              </div>
              {medError?.jumlahKeluar?.message && (
                <p className="text-xs text-danger mt-1 font-medium">
                  {medError.jumlahKeluar.message}
                </p>
              )}
            </div>
          ) : (
            <input
              id={`medicines.${index}.jumlah`}
              type="text"
              placeholder="mis. 1 botol"
              {...register(`medicines.${index}.jumlah` as const)}
              className="w-full px-3 py-2 text-sm bg-card border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-11"
            />
          )}
        </div>

        {/* Kolom Aturan Pakai */}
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
            placeholder="mis. 3x1 sesudah makan"
            {...register(`medicines.${index}.aturanPakai` as const)}
            className="w-full px-3 py-2 text-sm bg-card border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-11"
          />
        </div>

        {/* Tombol Hapus Baris */}
        <div className="sm:pt-6">
          <button
            type="button"
            onClick={() => onRemove(index)}
            aria-label={`Hapus baris obat ke-${index + 1}`}
            className="p-2.5 text-danger hover:bg-danger-bg rounded-lg border border-transparent hover:border-danger/30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger min-h-11 min-w-11 flex items-center justify-center"
          >
            <Trash2 size={16} aria-hidden />
          </button>
        </div>
      </div>
    </div>
  );
}
