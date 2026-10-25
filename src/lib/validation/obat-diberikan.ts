import { z } from "zod";
import {
  hitungPenguranganStok,
  isValidJumlahFormat,
} from "@/lib/obat/pengurangan-stok";

import { optionalNumber } from "./helpers";

/**
 * Skema validasi untuk satu baris obat yang diberikan, baik dari stok klinik
 * maupun obat lain (tanpa medicineId).
 */
export const prescribedMedicineItemSchema = z
  .object({
    medicineId: z.string().trim().optional().nullable(),
    namaObat: z.string().trim().min(1, "Nama obat wajib diisi"),
    jumlah: z.string().trim().min(1, "Jumlah obat wajib diisi"),
    satuan: z
      .string()
      .trim()
      .min(1, "Satuan wajib diisi")
      .max(20, "Satuan maksimal 20 karakter"),
    aturanPakai: z.string().trim().optional().nullable(),
    jumlahKeluar: optionalNumber(0, undefined, "Kurangi stok minimal 0.", true),
    satuanStok: z.string().trim().optional().nullable(),
    stokTersedia: z.number().optional().nullable(),
  })
  .superRefine((data, ctx) => {
    // 1. Validasi format jumlah (harus angka positif / pecahan / desimal lebih dari 0)
    if (!data.jumlah || !isValidJumlahFormat(data.jumlah)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["jumlah"],
        message: "Isi angka lebih dari 0.",
      });
      return;
    }

    // 2. Validasi satuan
    if (!data.satuan || !data.satuan.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["satuan"],
        message: "Satuan wajib diisi",
      });
      return;
    }

    const isFromStock = Boolean(data.medicineId && data.medicineId.trim());
    if (isFromStock) {
      if (data.satuanStok) {
        const hasil = hitungPenguranganStok({
          isCustom: false,
          satuanStok: data.satuanStok,
          stokTersedia: data.stokTersedia ?? undefined,
          jumlahInput: data.jumlah,
          satuanInput: data.satuan,
          kurangiStokManual: data.jumlahKeluar,
        });

        // Pada mode manual (satuan beda / pecahan), kurangi stok wajib diisi (boleh 0)
        if (hasil.butuhManual && (data.jumlahKeluar === null || data.jumlahKeluar === undefined)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["jumlahKeluar"],
            message: "Kurangi stok wajib diisi",
          });
          return;
        }

        if (hasil.galat) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["jumlahKeluar"],
            message: hasil.galat,
          });
        }
      } else {
        // Bila satuanStok belum diketahui di skema, pastikan jika bukan bulat otomatis maka jumlahKeluar wajib
        const isBulat = /^[1-9]\d*$/.test(data.jumlah.trim());
        if (!isBulat && (data.jumlahKeluar === null || data.jumlahKeluar === undefined)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["jumlahKeluar"],
            message: "Kurangi stok wajib diisi",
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
