import { z } from "zod";

/**
 * Skema validasi untuk satu baris obat yang diberikan, baik dari stok klinik
 * (memiliki medicineId dan jumlahKeluar bulat >= 1) maupun obat lain (tanpa medicineId).
 */
export const prescribedMedicineItemSchema = z
  .object({
    medicineId: z.string().trim().optional().nullable(),
    namaObat: z.string().trim().min(1, "Nama obat wajib diisi"),
    jumlahKeluar: z
      .union([z.number(), z.string(), z.null(), z.undefined()])
      .optional()
      .nullable(),
    jumlah: z.string().trim().optional().nullable(),
    aturanPakai: z.string().trim().optional().nullable(),
  })
  .superRefine((data, ctx) => {
    const isFromStock = Boolean(data.medicineId && data.medicineId.trim());
    if (isFromStock) {
      if (
        data.jumlahKeluar === null ||
        data.jumlahKeluar === undefined ||
        data.jumlahKeluar === ""
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["jumlahKeluar"],
          message: "Jumlah obat wajib diisi",
        });
        return;
      }

      const val = Number(data.jumlahKeluar);
      if (isNaN(val)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["jumlahKeluar"],
          message: "Jumlah harus berupa angka",
        });
      } else if (!Number.isInteger(val)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["jumlahKeluar"],
          message: "Jumlah harus berupa bilangan bulat",
        });
      } else if (val < 1) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["jumlahKeluar"],
          message: "Jumlah minimal 1",
        });
      }
    } else {
      // Baris obat lain
      if (
        data.jumlahKeluar !== null &&
        data.jumlahKeluar !== undefined &&
        data.jumlahKeluar !== ""
      ) {
        const val = Number(data.jumlahKeluar);
        if (isNaN(val) || !Number.isInteger(val) || val < 1) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["jumlahKeluar"],
            message: "Jumlah harus berupa bilangan bulat positif",
          });
        }
      }
    }
  });

export type PrescribedMedicineItem = z.infer<typeof prescribedMedicineItemSchema>;

/**
 * Skema daftar obat yang diberikan pada kunjungan (Pemeriksaan Umum / ANC).
 * Menolak duplikat obat stok yang sama, mengizinkan daftar kosong.
 */
export const prescribedMedicinesListSchema = z
  .array(prescribedMedicineItemSchema)
  .default([])
  .superRefine((medicines, ctx) => {
    const seenIds = new Set<string>();
    medicines.forEach((med, idx) => {
      const medId = med.medicineId?.trim();
      if (medId) {
        if (seenIds.has(medId)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: [idx, "namaObat"],
            message: "Obat ini sudah ada di baris lain",
          });
        }
        seenIds.add(medId);
      }
    });
  });

export type PrescribedMedicinesList = z.infer<typeof prescribedMedicinesListSchema>;
