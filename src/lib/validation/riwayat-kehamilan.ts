import { z } from "zod";
import { getTodayJakartaYmd } from "@/lib/pregnancy";

export const hasilKehamilanEnum = z.enum(
  ["LAHIR_HIDUP", "LAHIR_MATI", "KEGUGURAN"],
  {
    message: "Pilih hasil kehamilan.",
  },
);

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

const emptyToUndefined = (val: unknown) => {
  if (val === "" || val === null || val === undefined) return undefined;
  return val;
};

const tahunField = z
  .string()
  .min(1, "Tahun wajib diisi.")
  .refine((val) => {
    const n = parseInt(val, 10);
    return !isNaN(n) && n >= 1900;
  }, "Tahun tidak valid.");

const usiaKehamilanField = z.preprocess(
  emptyToUndefined,
  z
    .string()
    .refine((val) => {
      const n = parseInt(val, 10);
      return !isNaN(n) && n >= 4 && n <= 45;
    }, "Usia kehamilan harus antara 4 - 45 minggu.")
    .optional(),
);

const masalahField = z.preprocess(
  emptyToUndefined,
  z.string().trim().max(1000, "Catatan masalah maksimal 1000 karakter.").optional(),
);

const tahunLahirPasienField = z.number().optional();

// 1. Lahir Hidup
const lahirHidupSchema = z.object({
  hasil: z.literal("LAHIR_HIDUP"),
  tahun: tahunField,
  usiaKehamilanMinggu: usiaKehamilanField,
  kembar: z.boolean().optional(),
  beratLahirGram: z.preprocess(
    emptyToUndefined,
    z
      .string("Berat lahir wajib diisi untuk lahir hidup.")
      .min(1, "Berat lahir wajib diisi untuk lahir hidup.")
      .refine((val) => {
        const n = parseInt(val, 10);
        return !isNaN(n) && Number.isInteger(n) && n >= 200 && n <= 7000;
      }, "Berat lahir harus berupa bilangan bulat antara 200 - 7000 gram."),
  ),
  caraPersalinan: z.preprocess(
    emptyToUndefined,
    caraPersalinanEnum,
  ),
  penolong: z.preprocess(
    emptyToUndefined,
    penolongPersalinanEnum,
  ),
  masalah: masalahField,
  tahunLahirPasien: tahunLahirPasienField,
});

// 2. Lahir Mati (berat lahir opsional)
const lahirMatiSchema = z.object({
  hasil: z.literal("LAHIR_MATI"),
  tahun: tahunField,
  usiaKehamilanMinggu: usiaKehamilanField,
  kembar: z.boolean().optional(),
  beratLahirGram: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .refine((val) => {
        const n = parseInt(val, 10);
        return !isNaN(n) && Number.isInteger(n) && n >= 200 && n <= 7000;
      }, "Berat lahir harus berupa bilangan bulat antara 200 - 7000 gram.")
      .optional(),
  ),
  caraPersalinan: z.preprocess(
    emptyToUndefined,
    caraPersalinanEnum.optional(),
  ),
  penolong: z.preprocess(
    emptyToUndefined,
    penolongPersalinanEnum.optional(),
  ),
  masalah: masalahField,
  tahunLahirPasien: tahunLahirPasienField,
});

// 3. Keguguran
// Field tidak berlaku dibersihkan menjadi undefined melalui preprocessor
const keguguranSchema = z.object({
  hasil: z.literal("KEGUGURAN"),
  tahun: tahunField,
  usiaKehamilanMinggu: usiaKehamilanField,
  kembar: z.preprocess(() => undefined, z.undefined().optional()),
  beratLahirGram: z.preprocess(() => undefined, z.undefined().optional()),
  caraPersalinan: z.preprocess(() => undefined, z.undefined().optional()),
  penolong: z.preprocess(() => undefined, z.undefined().optional()),
  masalah: masalahField,
  tahunLahirPasien: tahunLahirPasienField,
});

export const pregnancyHistorySchema = z
  .discriminatedUnion("hasil", [
    lahirHidupSchema,
    lahirMatiSchema,
    keguguranSchema,
  ])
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
