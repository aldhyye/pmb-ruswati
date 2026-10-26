import { z } from "zod";
import { parsePureUtcDate, getTodayJakartaYmd } from "@/lib/pregnancy";

/**
 * Normalisasi nomor WhatsApp ke format 62xxxxxxxxxx
 */
export function normalisasiNoWhatsapp(val?: string | null): string | null {
  if (!val) return null;
  const trimmed = val.trim();
  if (!trimmed) return null;

  let cleaned = trimmed.replace(/\D/g, "");
  if (cleaned.startsWith("0")) {
    cleaned = "62" + cleaned.slice(1);
  } else if (cleaned.startsWith("8")) {
    cleaned = "62" + cleaned;
  }

  return cleaned;
}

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

  noWhatsapp: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((val) => {
      if (!val || val.trim() === "") return null;
      return normalisasiNoWhatsapp(val);
    })
    .refine(
      (val) => {
        if (!val) return true;
        return /^62\d{7,12}$/.test(val);
      },
      { message: "Nomor WhatsApp harus valid (9-14 digit, contoh: 081234567890)" },
    ),

  alamatPraktik: z
    .string()
    .trim()
    .max(200, "Alamat praktik maksimal 200 karakter")
    .optional()
    .nullable()
    .transform((val) => (val && val.trim() !== "" ? val.trim() : null)),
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
