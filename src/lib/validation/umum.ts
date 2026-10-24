import { z } from "zod";
import { parsePureUtcDate, getTodayJakartaYmd } from "@/lib/pregnancy";

export const medicineInputSchema = z.object({
  medicineId: z.string().uuid().optional().nullable(),
  namaObat: z.string().trim().min(1, "Nama obat tidak boleh kosong"),
  jumlahKeluar: z.coerce
    .number({ message: "Jumlah harus berupa angka" })
    .int("Jumlah harus berupa bilangan bulat")
    .min(1, "Jumlah minimal 1")
    .optional()
    .nullable(),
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
    sistolik: z
      .union([z.number(), z.string(), z.null(), z.undefined()])
      .refine((val) => {
        if (val === null || val === undefined || val === "") return true;
        const n = Number(String(val).replace(",", "."));
        return !isNaN(n) && Number.isInteger(n) && n >= 60 && n <= 260;
      }, "Sistolik harus berupa bilangan bulat antara 60 - 260 mmHg")
      .optional()
      .nullable(),

    diastolik: z
      .union([z.number(), z.string(), z.null(), z.undefined()])
      .refine((val) => {
        if (val === null || val === undefined || val === "") return true;
        const n = Number(String(val).replace(",", "."));
        return !isNaN(n) && Number.isInteger(n) && n >= 30 && n <= 160;
      }, "Diastolik harus berupa bilangan bulat antara 30 - 160 mmHg")
      .optional()
      .nullable(),

    suhuC: z
      .union([z.number(), z.string(), z.null(), z.undefined()])
      .refine((val) => {
        if (val === null || val === undefined || val === "") return true;
        const n = Number(String(val).replace(",", "."));
        return !isNaN(n) && n >= 30 && n <= 45;
      }, "Suhu tubuh harus antara 30 - 45 °C")
      .optional()
      .nullable(),

    nadi: z
      .union([z.number(), z.string(), z.null(), z.undefined()])
      .refine((val) => {
        if (val === null || val === undefined || val === "") return true;
        const n = Number(String(val).replace(",", "."));
        return !isNaN(n) && Number.isInteger(n) && n >= 30 && n <= 220;
      }, "Frekuensi nadi harus berupa bilangan bulat antara 30 - 220 x/menit")
      .optional()
      .nullable(),

    napas: z
      .union([z.number(), z.string(), z.null(), z.undefined()])
      .refine((val) => {
        if (val === null || val === undefined || val === "") return true;
        const n = Number(String(val).replace(",", "."));
        return !isNaN(n) && Number.isInteger(n) && n >= 5 && n <= 80;
      }, "Frekuensi napas harus berupa bilangan bulat antara 5 - 80 x/menit")
      .optional()
      .nullable(),

    beratBadanKg: z
      .union([z.number(), z.string(), z.null(), z.undefined()])
      .refine((val) => {
        if (val === null || val === undefined || val === "") return true;
        const n = Number(String(val).replace(",", "."));
        return !isNaN(n) && n >= 0.5 && n <= 250;
      }, "Berat badan harus antara 0,5 - 250 kg")
      .optional()
      .nullable(),

    // Diagnosis & Pelaksanaan/Tindakan (opsional)
    diagnosis: z.string().trim().optional().nullable(),
    tindakan: z
      .string()
      .trim()
      .max(1000, "Pelaksanaan/tindakan maksimal 1000 karakter.")
      .optional()
      .nullable(),

    // Obat (daftar baris opsional)
    medicines: z.array(medicineInputSchema).default([]),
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

    // Validasi duplikasi obat dari stok
    const seenMedIds = new Set<string>();
    data.medicines.forEach((med, idx) => {
      if (med.medicineId && med.medicineId.trim()) {
        if (seenMedIds.has(med.medicineId)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["medicines", idx, "namaObat"],
            message: "Obat ini sudah ada di baris lain",
          });
        }
        seenMedIds.add(med.medicineId);
      }
    });
  });

export type GeneralVisitInput = z.infer<typeof generalVisitSchema>;
