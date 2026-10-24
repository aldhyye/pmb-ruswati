import { z } from "zod";
import { parsePureUtcDate, getTodayJakartaYmd } from "@/lib/pregnancy";

export const STATUS_AKSEPTOR_ENUM = ["BARU", "ULANG", "GANTI_CARA", "CABUT"] as const;

export const kbVisitSchema = z
  .object({
    tanggalKunjungan: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD"),

    statusAkseptor: z.enum(STATUS_AKSEPTOR_ENUM, {
      required_error: "Pilih status akseptor",
      invalid_type_error: "Status akseptor tidak valid",
    }),

    metode: z.string().trim().min(1, "Pilih metode kontrasepsi"),
    metodeLainnya: z.string().trim().optional(),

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

    beratBadanKg: z.coerce
      .number({ invalid_type_error: "Berat badan harus berupa angka" })
      .min(20, "Berat badan minimal 20 kg")
      .max(200, "Berat badan maksimal 200 kg")
      .optional()
      .nullable(),

    tanggalKembali: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD")
      .optional()
      .nullable()
      .or(z.literal("")),

    keluhan: z.string().trim().optional().nullable(),
    catatan: z.string().trim().optional().nullable(),
  })
  .superRefine((data, ctx) => {
    const today = getTodayJakartaYmd();
    const tglKunjungan = parsePureUtcDate(data.tanggalKunjungan);
    const tglToday = parsePureUtcDate(today);

    // Tanggal kunjungan tidak boleh di masa depan
    if (tglKunjungan > tglToday) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["tanggalKunjungan"],
        message: "Tanggal kunjungan tidak boleh di masa depan",
      });
    }

    // Metode 'Lainnya' wajib mengisi nama metode
    if (data.metode === "Lainnya" && !data.metodeLainnya?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["metodeLainnya"],
        message: "Tuliskan nama metode kontrasepsi lainnya",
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

    // Tanggal kembali harus setelah tanggal kunjungan
    if (data.tanggalKembali) {
      const tglKembali = parsePureUtcDate(data.tanggalKembali);
      if (tglKembali <= tglKunjungan) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["tanggalKembali"],
          message: "Tanggal kembali harus setelah tanggal kunjungan",
        });
      }
    }
  });

export type KbVisitInput = z.infer<typeof kbVisitSchema>;
