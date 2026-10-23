import { z } from "zod";
import { getTodayJakartaYmd } from "@/lib/pregnancy";
import { hitungUsiaTahun } from "@/lib/format";

/**
 * Regex nomor telepon seluler / telepon Indonesia:
 * Mendukung format: 08..., 628..., +628... dengan panjang 9-15 digit.
 */
const phoneRegex = /^(\+62|62|0)8[1-9][0-9]{6,11}$/;

export const patientSchema = z
  .object({
    nama: z
      .string()
      .trim()
      .min(2, "Nama pasien minimal 2 karakter.")
      .max(100, "Nama pasien maksimal 100 karakter."),
    tanggalLahir: z.string().min(1, "Tanggal lahir wajib diisi."),
    jenisKelamin: z.enum(["PEREMPUAN", "LAKI_LAKI"], {
      message: "Pilih jenis kelamin.",
    }),
    alamat: z
      .string()
      .trim()
      .min(3, "Alamat minimal 3 karakter.")
      .max(255, "Alamat maksimal 255 karakter."),
    telepon: z
      .string()
      .trim()
      .refine((val) => {
        if (!val) return true; // telepon opsional
        return phoneRegex.test(val);
      }, "Format nomor telepon tidak valid (contoh: 081234567890).")
      .optional(),
    namaOrangTua: z
      .string()
      .trim()
      .max(100, "Nama orang tua atau wali maksimal 100 karakter.")
      .optional(),
    konfirmasiDuplikat: z.boolean().optional(),
  })
  .superRefine((data, ctx) => {
    if (!data.tanggalLahir) return;

    const todayYmd = getTodayJakartaYmd();
    const cleanBirth = data.tanggalLahir.split("T")[0].trim();

    // Tolak tanggal lahir di masa depan
    if (cleanBirth > todayYmd) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Tanggal lahir tidak boleh di masa depan.",
        path: ["tanggalLahir"],
      });
      return;
    }

    const birthParts = cleanBirth.split("-").map(Number);
    if (birthParts.length !== 3 || birthParts.some(isNaN)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Format tanggal lahir tidak valid.",
        path: ["tanggalLahir"],
      });
      return;
    }

    // Hitung umur pasien terhadap zona Asia/Jakarta
    const umurTahun = hitungUsiaTahun(cleanBirth, todayYmd);

    // Bila umur < 5 tahun, nama orang tua atau wali wajib diisi
    if (umurTahun < 5) {
      if (!data.namaOrangTua || data.namaOrangTua.trim().length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Nama orang tua atau wali wajib diisi untuk pasien berusia di bawah 5 tahun.",
          path: ["namaOrangTua"],
        });
      }
    }
  });

export type PatientInput = z.infer<typeof patientSchema>;

