import { z } from "zod";

/**
 * Skema validasi untuk satu baris obat yang diberikan, baik dari stok klinik
 * (memiliki medicineId dan jumlahKeluar bulat >= 1) maupun obat lain (tanpa medicineId).
 */
export const prescribedMedicineItemSchema = z
  .object({
    medicineId: z.string().trim().optional().nullable(),
    namaObat: z.string().trim().min(1, "Nama obat wajib diisi"),
    jumlahKeluar: z.coerce
      .number({ message: "Jumlah harus berupa angka" })
      .int("Jumlah harus berupa bilangan bulat")
      .min(1, "Jumlah minimal 1")
      .optional()
      .nullable(),
    satuan: z
      .string()
      .trim()
      .max(20, "Satuan maksimal 20 karakter")
      .optional()
      .nullable(),
    jumlah: z.string().trim().optional().nullable(),
    aturanPakai: z.string().trim().optional().nullable(),
  })
  .superRefine((data, ctx) => {
    const isFromStock = Boolean(data.medicineId && data.medicineId.trim());
    if (isFromStock) {
      if (data.jumlahKeluar === null || data.jumlahKeluar === undefined) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["jumlahKeluar"],
          message: "Jumlah obat wajib diisi",
        });
      }
    } else {
      // Obat lain (tanpa stok): Satuan wajib (maks 20 karakter)
      const satuan = data.satuan?.trim();
      const jumlahStr = data.jumlah?.trim() || "";

      let hasUnit = Boolean(satuan);
      if (!hasUnit && jumlahStr) {
        const parts = jumlahStr.split(/\s+/);
        if (parts.length >= 2 && parts[parts.length - 1].length > 0) {
          hasUnit = true;
        }
      }

      if (!hasUnit) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["satuan"],
          message: "Satuan wajib diisi untuk obat lain",
        });
      }

      if (!jumlahStr && !satuan) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["jumlah"],
          message: "Jumlah obat wajib diisi",
        });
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
