import { z } from "zod";
import { getTodayJakartaYmd } from "@/lib/pregnancy";

export const hasilKehamilanEnum = z.enum(["LAHIR_HIDUP", "LAHIR_MATI", "KEGUGURAN"], {
  message: "Pilih hasil kehamilan.",
});

export const caraPersalinanEnum = z.enum(
  ["NORMAL", "SECTIO_CAESAREA", "VAKUM", "FORCEPS", "LAINNYA"],
  {
    message: "Pilih cara persalinan.",
  },
);

export const penolongPersalinanEnum = z.enum(
  ["BIDAN", "DOKTER", "DUKUN", "LAINNYA"],
  {
    message: "Pilih penolong persalinan.",
  },
);

export const pregnancyHistorySchema = z
  .object({
    tahun: z
      .string()
      .min(1, "Tahun wajib diisi.")
      .refine((val) => {
        const n = parseInt(val, 10);
        return !isNaN(n) && n >= 1900;
      }, "Tahun tidak valid."),
    hasil: hasilKehamilanEnum,
    usiaKehamilanMinggu: z
      .string()
      .refine((val) => {
        if (!val || val.trim() === "") return true;
        const n = parseInt(val, 10);
        return !isNaN(n) && n >= 4 && n <= 45;
      }, "Usia kehamilan harus antara 4 - 45 minggu.")
      .optional(),
    kembar: z.boolean().optional(),
    beratLahirGram: z
      .string()
      .refine((val) => {
        if (!val || val.trim() === "") return true;
        const n = parseInt(val, 10);
        return !isNaN(n) && Number.isInteger(n) && n >= 200 && n <= 7000;
      }, "Berat lahir harus berupa bilangan bulat antara 200 - 7000 gram.")
      .optional(),
    caraPersalinan: caraPersalinanEnum.optional(),
    penolong: penolongPersalinanEnum.optional(),
    masalah: z.string().trim().max(1000, "Catatan masalah maksimal 1000 karakter.").optional(),
    tahunLahirPasien: z.number().optional(),
  })
  .superRefine((data, ctx) => {
    const todayYear = parseInt(getTodayJakartaYmd().split("-")[0], 10);
    const tahunNum = parseInt(data.tahun, 10);

    if (tahunNum > todayYear) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Tahun tidak boleh melewati tahun berjalan.",
        path: ["tahun"],
      });
    }

    if (data.tahunLahirPasien && tahunNum < data.tahunLahirPasien) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Tahun tidak boleh lebih awal dari tahun lahir pasien (${data.tahunLahirPasien}).`,
        path: ["tahun"],
      });
    }
  });

export type PregnancyHistoryInput = z.infer<typeof pregnancyHistorySchema>;
