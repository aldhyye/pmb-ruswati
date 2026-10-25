import { z } from "zod";
import { parsePureUtcDate, getTodayJakartaYmd } from "@/lib/pregnancy";

/**
 * Skema validasi pengaturan kuota dan hari buka klinik.
 */
export const clinicSettingSchema = z.object({
  kuotaHarian: z.coerce
    .number({ message: "Kuota harian harus berupa angka" })
    .int("Kuota harian harus berupa bilangan bulat")
    .min(1, "Kuota harian minimal 1 pasien")
    .max(100, "Kuota harian maksimal 100 pasien"),

  hariBuka: z
    .array(z.coerce.number().int().min(1).max(7))
    .min(1, "Pilih minimal satu hari buka praktik")
    .transform((arr) => {
      const sorted = Array.from(new Set(arr)).sort((a, b) => a - b);
      return sorted.join(",");
    }),

  maksHariBooking: z.coerce
    .number({ message: "Maksimal hari booking harus berupa angka" })
    .int("Maksimal hari booking harus berupa bilangan bulat")
    .min(1, "Maksimal hari booking minimal 1 hari ke depan")
    .max(60, "Maksimal hari booking maksimal 60 hari ke depan"),
});

export type ClinicSettingInput = z.input<typeof clinicSettingSchema>;
export type ClinicSettingOutput = z.output<typeof clinicSettingSchema>;

/**
 * Skema validasi penambahan tanggal tutup klinik.
 */
export const clinicClosureSchema = z
  .object({
    tanggal: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD"),
    alasan: z
      .string()
      .trim()
      .max(200, "Alasan penutupan maksimal 200 karakter")
      .optional()
      .nullable(),
  })
  .superRefine((data, ctx) => {
    const todayStr = getTodayJakartaYmd();
    const dTarget = parsePureUtcDate(data.tanggal);
    const dToday = parsePureUtcDate(todayStr);

    if (dTarget.getTime() <= dToday.getTime()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["tanggal"],
        message: "Tanggal tutup harus merupakan tanggal mendatang (mulai besok).",
      });
    }
  });

export type ClinicClosureInput = z.infer<typeof clinicClosureSchema>;
