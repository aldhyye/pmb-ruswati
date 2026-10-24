import { z } from "zod";
import { parsePureUtcDate, getTodayJakartaYmd } from "@/lib/pregnancy";

export const vaccineDoseInputSchema = z.object({
  jenisVaksin: z.string().trim().min(1, "Pilih atau isi jenis vaksin"),
  namaVaksinLainnya: z.string().trim().optional(),
  dosisKe: z.coerce
    .number()
    .int()
    .min(1, "Dosis minimal ke-1")
    .max(4, "Dosis maksimal ke-4")
    .optional()
    .nullable(),
});

export type VaccineDoseInput = z.infer<typeof vaccineDoseInputSchema>;

export const immunizationVisitSchema = z
  .object({
    tanggalKunjungan: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD"),
    tanggalLahirPasien: z.string().trim().optional(),

    doses: z.array(vaccineDoseInputSchema).default([]),

    beratBadanKg: z.coerce
      .number({ invalid_type_error: "Berat badan harus berupa angka" })
      .min(0.5, "Berat badan minimal 0,5 kg")
      .max(80, "Berat badan maksimal 80 kg")
      .optional()
      .nullable(),

    tinggiBadanCm: z.coerce
      .number({ invalid_type_error: "Tinggi/panjang badan harus berupa angka" })
      .min(30, "Panjang/tinggi badan minimal 30 cm")
      .max(180, "Panjang/tinggi badan maksimal 180 cm")
      .optional()
      .nullable(),

    lingkarKepalaCm: z.coerce
      .number({ invalid_type_error: "Lingkar kepala harus berupa angka" })
      .min(25, "Lingkar kepala minimal 25 cm")
      .max(65, "Lingkar kepala maksimal 65 cm")
      .optional()
      .nullable(),

    tanggalBerikutnya: z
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

    // Tanggal kunjungan tidak boleh masa depan
    if (tglKunjungan > tglToday) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["tanggalKunjungan"],
        message: "Tanggal kunjungan tidak boleh di masa depan",
      });
    }

    // Tanggal kunjungan tidak boleh sebelum tanggal lahir
    if (data.tanggalLahirPasien) {
      const tglLahir = parsePureUtcDate(data.tanggalLahirPasien);
      if (tglKunjungan < tglLahir) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["tanggalKunjungan"],
          message: "Tanggal kunjungan tidak boleh sebelum tanggal lahir pasien",
        });
      }
    }

    // Tanggal berikutnya harus setelah tanggal kunjungan
    if (data.tanggalBerikutnya) {
      const tglNext = parsePureUtcDate(data.tanggalBerikutnya);
      if (tglNext <= tglKunjungan) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["tanggalBerikutnya"],
          message: "Tanggal kunjungan berikutnya harus setelah tanggal kunjungan",
        });
      }
    }

    // Syarat simpan: minimal satu vaksin ATAU berat badan
    const validDoses = data.doses.filter((d) => {
      const finalName =
        d.jenisVaksin === "Lainnya" ? d.namaVaksinLainnya?.trim() : d.jenisVaksin.trim();
      return Boolean(finalName);
    });

    const hasVaccine = validDoses.length > 0;
    const hasWeight =
      data.beratBadanKg !== undefined &&
      data.beratBadanKg !== null &&
      !isNaN(data.beratBadanKg);

    if (!hasVaccine && !hasWeight) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["beratBadanKg"],
        message:
          "Wajib mencatat minimal satu vaksin atau berat badan (kunjungan penimbangan)",
      });
    }

    // Vaksin dan dosis yang sama tidak boleh dua kali dalam satu kunjungan
    const seen = new Set<string>();
    validDoses.forEach((dose, index) => {
      const resolvedName =
        dose.jenisVaksin === "Lainnya"
          ? dose.namaVaksinLainnya?.trim() || "Lainnya"
          : dose.jenisVaksin.trim();
      const doseKey = `${resolvedName.toLowerCase()}::${dose.dosisKe ?? "none"}`;
      if (seen.has(doseKey)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["doses", index, "jenisVaksin"],
          message: "Kombinasi vaksin dan dosis yang sama sudah dicatat",
        });
      }
      seen.add(doseKey);
    });
  });

export type ImmunizationVisitInput = z.infer<typeof immunizationVisitSchema>;
