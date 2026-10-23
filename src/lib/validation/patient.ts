import { z } from "zod";

/**
 * Regex nomor telepon seluler / telepon Indonesia:
 * Mendukung format: 08..., 628..., +628... dengan panjang 9-15 digit.
 */
const phoneRegex = /^(\+62|62|0)8[1-9][0-9]{6,11}$/;

export const patientSchema = z.object({
  nama: z
    .string()
    .trim()
    .min(2, "Nama pasien minimal 2 karakter.")
    .max(100, "Nama pasien maksimal 100 karakter."),
  tanggalLahir: z
    .string()
    .min(1, "Tanggal lahir wajib diisi.")
    .refine((val) => {
      const date = new Date(val);
      if (isNaN(date.getTime())) return false;
      const today = new Date();
      today.setHours(23, 59, 59, 999);
      return date <= today;
    }, "Tanggal lahir tidak boleh di masa depan."),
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
  konfirmasiDuplikat: z.boolean().optional(),
});

export type PatientInput = z.infer<typeof patientSchema>;
