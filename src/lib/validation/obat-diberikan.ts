import { z } from "zod";
import {
  hitungPenguranganStok,
  isValidJumlahFormat,
} from "@/lib/obat/pengurangan-stok";
import { optionalNumber } from "./helpers";

export const MEDICINES_FORM_KEY = "medicinesJson";

/**
 * Serialisasi daftar obat yang diberikan ke string JSON untuk FormData.
 */
export function serialisasiDaftarObat(
  items: PrescribedMedicineItem[] | undefined | null,
): string {
  return JSON.stringify(items || []);
}

/**
 * Deserialisasi nilai FormData mentah (string JSON atau array) menjadi array objek obat.
 */
export function deserialisasiDaftarObat(raw: unknown): unknown[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    try {
      const parsed = JSON.parse(trimmed);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

/**
 * Mengubah ZodError menjadi Record<string, string[]> dengan path lengkap titik
 * (mis. "medicines.0.jumlah", "medicines.1.jumlahKeluar") agar indeks baris tidak hilang.
 */
export function petakanZodKeFieldErrors(
  error: z.ZodError,
): Record<string, string[]> {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const pathStr = issue.path.join(".");
    if (!pathStr) continue;
    if (!fieldErrors[pathStr]) {
      fieldErrors[pathStr] = [];
    }
    fieldErrors[pathStr].push(issue.message);
  }
  return fieldErrors;
}

/**
 * Skema validasi untuk satu baris obat yang diberikan, baik dari stok klinik
 * maupun obat lain (tanpa medicineId).
 */
export const prescribedMedicineItemSchema = z
  .object({
    recordMedicineId: z.string().trim().optional().nullable(),
    medicineId: z.string().trim().optional().nullable(),
    namaObat: z.string().trim().min(1, "Nama obat wajib diisi"),
    jumlah: z.string().trim().min(1, "Jumlah obat wajib diisi"),
    satuan: z
      .string()
      .trim()
      .min(1, "Satuan wajib diisi")
      .max(20, "Satuan maksimal 20 karakter"),
    aturanPakai: z.string().trim().optional().nullable(),
    jumlahKeluar: optionalNumber(
      0,
      undefined,
      "Kurangi stok harus berupa bilangan bulat 0 atau lebih",
      true,
    ),
    jumlahKeluarLama: optionalNumber(
      0,
      undefined,
      "Jumlah keluar lama harus bilangan bulat non-negatif",
      true,
    ),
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
        const effectiveStok =
          data.stokTersedia !== undefined && data.stokTersedia !== null
            ? data.stokTersedia + (data.jumlahKeluarLama ?? 0)
            : undefined;

        const hasil = hitungPenguranganStok({
          isCustom: false,
          satuanStok: data.satuanStok,
          stokTersedia: effectiveStok,
          jumlahInput: data.jumlah,
          satuanInput: data.satuan,
          kurangiStokManual: data.jumlahKeluar,
        });

        // Pada mode manual (satuan beda / pecahan), kurangi stok wajib diisi (boleh 0)
        if (
          hasil.butuhManual &&
          (data.jumlahKeluar === null || data.jumlahKeluar === undefined)
        ) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["jumlahKeluar"],
            message: "Kurangi stok wajib diisi (isi 0 jika tidak mengurangi stok)",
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
      }
    }
  });

export type PrescribedMedicineItem = z.infer<typeof prescribedMedicineItemSchema>;

/**
 * Skema daftar obat yang diberikan pada kunjungan (Pemeriksaan Umum / ANC).
 * Menolak duplikat obat stok yang sama, mengizinkan daftar kosong,
 * dan memastikan pesan galat menyertakan nama obat dan nomor baris.
 */
export const prescribedMedicinesListSchema = z
  .array(prescribedMedicineItemSchema)
  .default([])
  .superRefine((medicines, ctx) => {
    const seenIds = new Set<string>();
    medicines.forEach((med, idx) => {
      const medId = med.medicineId?.trim();
      const nama = med.namaObat?.trim() || `Obat ${idx + 1}`;
      if (medId) {
        if (seenIds.has(medId)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: [idx, "namaObat"],
            message: `${nama} (baris ${idx + 1}): Obat ini sudah ada di baris lain.`,
          });
        }
        seenIds.add(medId);
      }
    });
  });

export type PrescribedMedicinesList = z.infer<typeof prescribedMedicinesListSchema>;

