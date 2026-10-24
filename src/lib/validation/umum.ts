import { z } from "zod";
import { parsePureUtcDate, getTodayJakartaYmd } from "@/lib/pregnancy";

export const medicineInputSchema = z.object({
  namaObat: z.string().trim().min(1, "Nama obat tidak boleh kosong"),
  jumlah: z.string().trim().optional().nullable(),
  aturanPakai: z.string().trim().optional().nullable(),
});

export type MedicineInput = z.infer<typeof medicineInputSchema>;

export const generalVisitSchema = z
  .object({
    tanggalKunjungan: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD"),

    keluhan: z.string().trim().min(1, "Keluhan utama wajib diisi"),

    // Tanda vital (semua opsional)
    sistolik: z.coerce
      .number({ invalid_type_error: "Sistolik harus berupa angka" })
      .min(60, "Sistolik minimal 60 mmHg")
      .max(260, "Sistolik maksimal 260 mmHg")
      .optional()
      .nullable(),

    diastolik: z.coerce
      .number({ invalid_type_error: "Diastolik harus berupa angka" })
      .min(30, "Diastolik minimal 30 mmHg")
      .max(160, "Diastolik maksimal 160 mmHg")
      .optional()
      .nullable(),

    suhuC: z.coerce
      .number({ invalid_type_error: "Suhu harus berupa angka" })
      .min(30, "Suhu tubuh minimal 30 °C")
      .max(45, "Suhu tubuh maksimal 45 °C")
      .optional()
      .nullable(),

    nadi: z.coerce
      .number({ invalid_type_error: "Nadi harus berupa angka" })
      .min(30, "Frekuensi nadi minimal 30 x/menit")
      .max(220, "Frekuensi nadi maksimal 220 x/menit")
      .optional()
      .nullable(),

    napas: z.coerce
      .number({ invalid_type_error: "Napas harus berupa angka" })
      .min(5, "Frekuensi napas minimal 5 x/menit")
      .max(80, "Frekuensi napas maksimal 80 x/menit")
      .optional()
      .nullable(),

    beratBadanKg: z.coerce
      .number({ invalid_type_error: "Berat badan harus berupa angka" })
      .min(0.5, "Berat badan minimal 0,5 kg")
      .max(250, "Berat badan maksimal 250 kg")
      .optional()
      .nullable(),

    // Diagnosis & Tindakan (opsional)
    diagnosis: z.string().trim().optional().nullable(),
    tindakan: z.string().trim().optional().nullable(),

    // Obat (daftar baris opsional)
    medicines: z.array(medicineInputSchema).default([]),

    // Catatan (opsional)
    catatan: z.string().trim().optional().nullable(),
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
    const hasSis = data.sistolik !== undefined && data.sistolik !== null && !isNaN(data.sistolik);
    const hasDia = data.diastolik !== undefined && data.diastolik !== null && !isNaN(data.diastolik);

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
      if (data.sistolik! <= data.diastolik!) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["sistolik"],
          message: "Sistolik harus lebih besar dari diastolik",
        });
      }
    }
  });

export type GeneralVisitInput = z.infer<typeof generalVisitSchema>;
