import { z } from "zod";
import { parsePureUtcDate, getTodayJakartaYmd } from "@/lib/pregnancy";

export const SATUAN_OBAT_SARAN = [
  "tablet",
  "kapsul",
  "botol",
  "sachet",
  "ampul",
  "vial",
  "tube",
  "strip",
] as const;

export const obatFormSchema = z
  .object({
    nama: z
      .string()
      .trim()
      .min(1, "Nama obat wajib diisi")
      .max(100, "Nama obat maksimal 100 karakter"),
    satuan: z
      .string()
      .trim()
      .min(1, "Satuan obat wajib diisi")
      .max(30, "Satuan obat maksimal 30 karakter"),
    batasMinimum: z.coerce
      .number({ message: "Batas minimum harus berupa angka" })
      .int("Batas minimum harus bilangan bulat")
      .min(0, "Batas minimum tidak boleh negatif"),
    stokAwalJumlah: z.coerce
      .number()
      .int("Jumlah stok awal harus bilangan bulat")
      .min(0, "Jumlah stok awal minimal 0")
      .optional()
      .nullable(),
    stokAwalKedaluwarsa: z
      .string()
      .trim()
      .optional()
      .nullable(),
  })
  .superRefine((val, ctx) => {
    if (val.stokAwalJumlah && val.stokAwalJumlah > 0 && val.stokAwalKedaluwarsa) {
      const today = parsePureUtcDate(getTodayJakartaYmd());
      const expDate = parsePureUtcDate(val.stokAwalKedaluwarsa);
      if (isNaN(expDate.getTime())) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["stokAwalKedaluwarsa"],
          message: "Format tanggal kedaluwarsa tidak valid",
        });
      } else if (expDate < today) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["stokAwalKedaluwarsa"],
          message: "Tanggal kedaluwarsa stok awal tidak boleh sebelum hari ini",
        });
      }
    }
  });

export type ObatFormValues = z.infer<typeof obatFormSchema>;
