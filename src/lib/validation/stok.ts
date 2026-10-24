import { z } from "zod";
import { parsePureUtcDate, getTodayJakartaYmd } from "@/lib/pregnancy";

export const catatStokMasukSchema = z
  .object({
    medicineId: z.string().uuid("ID obat tidak valid"),
    jumlah: z.coerce
      .number({ message: "Jumlah harus berupa angka" })
      .int("Jumlah harus bilangan bulat")
      .min(1, "Jumlah masuk minimal 1"),
    kedaluwarsa: z
      .string()
      .trim()
      .optional()
      .nullable(),
    alasan: z
      .enum(["PEMBELIAN", "STOK_AWAL", "KOREKSI", "PEMAKAIAN_PASIEN", "RUSAK_KEDALUWARSA"])
      .default("PEMBELIAN"),
    catatan: z
      .string()
      .trim()
      .max(255, "Catatan maksimal 255 karakter")
      .optional()
      .nullable(),
  })
  .superRefine((val, ctx) => {
    if (val.kedaluwarsa) {
      const today = parsePureUtcDate(getTodayJakartaYmd());
      const expDate = parsePureUtcDate(val.kedaluwarsa);
      if (isNaN(expDate.getTime())) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["kedaluwarsa"],
          message: "Format tanggal kedaluwarsa tidak valid",
        });
      } else if (expDate < today) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["kedaluwarsa"],
          message: "Tanggal kedaluwarsa tidak boleh sebelum hari ini",
        });
      }
    }
  });

export const koreksiStokSchema = z.object({
  batchId: z.string().uuid("ID batch tidak valid"),
  jenis: z.enum(["TAMBAH", "KURANGI"], {
    message: "Jenis koreksi harus Tambah atau Kurangi",
  }),
  jumlah: z.coerce
    .number({ message: "Jumlah harus berupa angka" })
    .int("Jumlah harus bilangan bulat")
    .min(1, "Jumlah koreksi minimal 1"),
  alasan: z.enum(["KOREKSI", "RUSAK_KEDALUWARSA"], {
    message: "Alasan harus Koreksi atau Rusak/Kedaluwarsa",
  }),
  catatan: z
    .string()
    .trim()
    .min(1, "Catatan koreksi wajib diisi")
    .max(255, "Catatan maksimal 255 karakter"),
});

export type CatatStokMasukValues = z.infer<typeof catatStokMasukSchema>;
export type KoreksiStokValues = z.infer<typeof koreksiStokSchema>;
