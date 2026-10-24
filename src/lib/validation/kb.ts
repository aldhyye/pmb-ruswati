import { z } from "zod";
import { parsePureUtcDate, getTodayJakartaYmd } from "@/lib/pregnancy";
import { optionalDate } from "./helpers";

export const STATUS_AKSEPTOR_ENUM = ["BARU", "ULANG", "GANTI_CARA", "CABUT"] as const;

export const kbVisitSchema = z
  .object({
    tanggalKunjungan: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD"),

    statusAkseptor: z.enum(STATUS_AKSEPTOR_ENUM),

    hphtTerakhir: optionalDate("Format tanggal HPHT tidak valid."),
    dipastikanTidakHamil: z.boolean(),

    metode: z.string().trim().min(1, "Pilih metode kontrasepsi"),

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

    tanggalKembali: optionalDate("Format tanggal harus YYYY-MM-DD"),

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

    // HPHT terakhir tidak boleh setelah tanggal kunjungan
    if (data.hphtTerakhir) {
      const tglHpht = parsePureUtcDate(data.hphtTerakhir);
      if (tglHpht > tglKunjungan) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["hphtTerakhir"],
          message: "HPHT tidak boleh setelah tanggal kunjungan",
        });
      }
    }

    // Kotak centang kepastian tidak hamil wajib untuk BARU, ULANG, GANTI_CARA
    if (data.statusAkseptor !== "CABUT" && !data.dipastikanTidakHamil) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["dipastikanTidakHamil"],
        message: "Pastikan pasien tidak hamil sebelum menyimpan.",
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

    // Untuk jenis akseptor Cabut, hanya metode IUD dan Implan yang bisa dipilih
    if (data.statusAkseptor === "CABUT") {
      if (data.metode !== "IUD" && data.metode !== "Implan") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["metode"],
          message: "Hanya IUD dan implan yang bisa dicabut.",
        });
      }
    }

    // Tanggal kembali harus setelah tanggal kunjungan (tidak berlaku untuk CABUT)
    if (data.statusAkseptor !== "CABUT" && data.tanggalKembali) {
      const tglKembali = parsePureUtcDate(data.tanggalKembali);
      if (tglKembali <= tglKunjungan) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["tanggalKembali"],
          message: "Tanggal kembali harus setelah tanggal kunjungan",
        });
      }
    }
  })
  .transform((data) => {
    if (data.statusAkseptor === "CABUT") {
      return {
        ...data,
        tanggalKembali: undefined,
      };
    }
    return data;
  });

export type KbVisitInput = z.infer<typeof kbVisitSchema>;
