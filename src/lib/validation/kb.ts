import { z } from "zod";
import { parsePureUtcDate, getTodayJakartaYmd } from "@/lib/pregnancy";

export const STATUS_AKSEPTOR_ENUM = ["BARU", "ULANG", "GANTI_CARA", "CABUT"] as const;

export const kbVisitSchema = z
  .object({
    tanggalKunjungan: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD"),

    statusAkseptor: z.enum(STATUS_AKSEPTOR_ENUM),

    metode: z.string().trim().min(1, "Pilih metode kontrasepsi"),
    metodeLainnya: z.string().trim().optional(),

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

    beratBadanKg: z
      .union([z.number(), z.string(), z.null(), z.undefined()])
      .refine((val) => {
        if (val === null || val === undefined || val === "") return true;
        const n = Number(String(val).replace(",", "."));
        return !isNaN(n) && n >= 20 && n <= 200;
      }, "Berat badan harus antara 20 - 200 kg")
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
