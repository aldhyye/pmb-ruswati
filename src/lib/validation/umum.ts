import { z } from "zod";
import { parsePureUtcDate, getTodayJakartaYmd } from "@/lib/pregnancy";
import { optionalNumber } from "./helpers";
import {
  prescribedMedicineItemSchema,
  prescribedMedicinesListSchema,
  type PrescribedMedicineItem,
} from "./obat-diberikan";

export const medicineInputSchema = prescribedMedicineItemSchema;
export type MedicineInput = PrescribedMedicineItem;

export const generalVisitSchema = z
  .object({
    tanggalKunjungan: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD"),

    keluhan: z.string().trim().min(1, "Keluhan utama wajib diisi"),

    // Tanda vital (semua opsional)
    sistolik: optionalNumber(60, 260, "Sistolik harus berupa bilangan bulat antara 60 - 260 mmHg", true),
    diastolik: optionalNumber(30, 160, "Diastolik harus berupa bilangan bulat antara 30 - 160 mmHg", true),
    suhuC: optionalNumber(30, 45, "Suhu tubuh harus antara 30 - 45 °C"),
    nadi: optionalNumber(30, 220, "Frekuensi nadi harus berupa bilangan bulat antara 30 - 220 x/menit", true),
    napas: optionalNumber(5, 80, "Frekuensi napas harus berupa bilangan bulat antara 5 - 80 x/menit", true),
    beratBadanKg: optionalNumber(0.5, 250, "Berat badan harus antara 0,5 - 250 kg"),

    // Diagnosis & Pelaksanaan/Tindakan (opsional)
    diagnosis: z.string().trim().optional().nullable(),
    tindakan: z
      .string()
      .trim()
      .max(1000, "Pelaksanaan/tindakan maksimal 1000 karakter.")
      .optional()
      .nullable(),

    // Obat (daftar baris opsional)
    medicines: prescribedMedicinesListSchema.default([]),
  })
  .superRefine((data, ctx) => {
    const today = getTodayJakartaYmd();
    const tglKunjungan = parsePureUtcDate(data.tanggalKunjungan);
    const tglToday = parsePureUtcDate(today);

    // Tanggal kunjungan tidak boleh masa depan
    if (tglKunjungan > tglToday) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["tanggalKunjungan"],
        message: "Tanggal kunjungan tidak boleh di masa depan",
      });
    }

    // Validasi kelengkapan & relasi tekanan darah
    const hasSis =
      data.sistolik !== undefined &&
      data.sistolik !== null &&
      data.sistolik !== "" &&
      !isNaN(Number(String(data.sistolik).replace(",", ".")));
    const hasDia =
      data.diastolik !== undefined &&
      data.diastolik !== null &&
      data.diastolik !== "" &&
      !isNaN(Number(String(data.diastolik).replace(",", ".")));

    if (hasSis && !hasDia) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["diastolik"],
        message: "Diastolik harus diisi jika sistolik diisi",
      });
    } else if (!hasSis && hasDia) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["sistolik"],
        message: "Sistolik harus diisi jika diastolik diisi",
      });
    } else if (hasSis && hasDia) {
      const sis = Number(String(data.sistolik).replace(",", "."));
      const dia = Number(String(data.diastolik).replace(",", "."));
      if (sis <= dia) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["sistolik"],
          message: "Sistolik harus lebih besar dari diastolik",
        });
      }
    }
  });

export type GeneralVisitInput = z.infer<typeof generalVisitSchema>;
