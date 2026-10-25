import { z } from "zod";
import { parsePureUtcDate, getTodayJakartaYmd } from "@/lib/pregnancy";
import { optionalEnum } from "./helpers";
import { prescribedMedicinesListSchema } from "./obat-diberikan";

export const ancVisitSchema = z
  .object({
    tanggalKunjungan: z
      .string()
      .min(1, "Tanggal kunjungan wajib diisi.")
      .refine((val) => {
        const date = parsePureUtcDate(val);
        return !isNaN(date.getTime());
      }, "Format tanggal kunjungan tidak valid.")
      .refine((val) => {
        const today = getTodayJakartaYmd();
        return val <= today;
      }, "Tanggal kunjungan tidak boleh di masa depan."),
    sistolik: z
      .string()
      .min(1, "Tekanan darah sistolik wajib diisi.")
      .refine((val) => {
        const n = Number(val);
        return !isNaN(n) && Number.isInteger(n) && n >= 60 && n <= 260;
      }, "Sistolik harus berupa bilangan bulat antara 60 - 260 mmHg."),
    diastolik: z
      .string()
      .min(1, "Tekanan darah diastolik wajib diisi.")
      .refine((val) => {
        const n = Number(val);
        return !isNaN(n) && Number.isInteger(n) && n >= 30 && n <= 160;
      }, "Diastolik harus berupa bilangan bulat antara 30 - 160 mmHg."),
    beratBadanKg: z
      .string()
      .min(1, "Berat badan wajib diisi.")
      .refine((val) => {
        const n = Number(val.replace(",", "."));
        return !isNaN(n) && n >= 20 && n <= 200;
      }, "Berat badan harus antara 20 - 200 kg."),
    tinggiBadanCm: z
      .string()
      .min(1, "Tinggi badan wajib diisi.")
      .refine((val) => {
        const n = Number(val.replace(",", "."));
        return !isNaN(n) && n >= 100 && n <= 220;
      }, "Tinggi badan harus antara 100 - 220 cm."),
    lilaCm: z
      .string()
      .refine((val) => {
        if (!val || val.trim() === "") return true;
        const n = Number(val.replace(",", "."));
        return !isNaN(n) && n >= 10 && n <= 50;
      }, "Lingkar lengan atas (LILA) harus antara 10 - 50 cm.")
      .optional(),
    statusTd: optionalEnum(["BELUM", "T1", "T2", "T3", "T4", "T5", "TIDAK_TAHU"] as const),
    tinggiFundusCm: z
      .string()
      .refine((val) => {
        if (!val || val.trim() === "") return true;
        const n = Number(val.replace(",", "."));
        return !isNaN(n) && n >= 0 && n <= 60;
      }, "Tinggi fundus uteri (TFU) harus antara 0 - 60 cm.")
      .optional(),
    djj: z
      .string()
      .refine((val) => {
        if (!val || val.trim() === "") return true;
        const n = Number(val);
        return !isNaN(n) && Number.isInteger(n) && n >= 60 && n <= 220;
      }, "Denyut jantung janin (DJJ) harus antara 60 - 220 bpm.")
      .optional(),
    keluhan: z.string().trim().max(1000, "Keluhan maksimal 1000 karakter.").optional(),
    hpht: z
      .string()
      .min(1, "HPHT wajib diisi.")
      .refine((val) => {
        const date = parsePureUtcDate(val);
        return !isNaN(date.getTime());
      }, "Format HPHT tidak valid."),
    tindakan: z.string().trim().max(1000, "Tindakan maksimal 1000 karakter.").optional(),
    catatan: z.string().trim().max(1000, "Catatan bidan maksimal 1000 karakter.").optional(),
    medicines: prescribedMedicinesListSchema.default([]),
  })

  .refine(
    (data) => {
      const sis = Number(data.sistolik);
      const dia = Number(data.diastolik);
      if (isNaN(sis) || isNaN(dia)) return true;
      return sis > dia;
    },
    {
      message: "Tekanan darah sistolik harus lebih besar dari diastolik.",
      path: ["sistolik"],
    },
  )
  .superRefine((data, ctx) => {
    const hpht = parsePureUtcDate(data.hpht);
    const kunjungan = parsePureUtcDate(data.tanggalKunjungan);
    if (isNaN(hpht.getTime()) || isNaN(kunjungan.getTime())) return;

    if (hpht.getTime() >= kunjungan.getTime()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "HPHT harus sebelum tanggal kunjungan.",
        path: ["hpht"],
      });
      return;
    }

    const MS_PER_DAY = 24 * 60 * 60 * 1000;
    const selisihHari = Math.round((kunjungan.getTime() - hpht.getTime()) / MS_PER_DAY);
    if (selisihHari > 300) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "HPHT tidak boleh lebih dari 300 hari sebelum tanggal kunjungan.",
        path: ["hpht"],
      });
    }
  });

export type AncVisitInput = z.infer<typeof ancVisitSchema>;
