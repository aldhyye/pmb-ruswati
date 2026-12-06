import { z } from "zod";

const kataSandiBaruSchema = z
  .string()
  .min(8, "Kata sandi minimal 8 karakter.")
  .max(72, "Kata sandi maksimal 72 karakter.")
  .regex(/[A-Za-z]/, "Kata sandi wajib mengandung minimal satu huruf.")
  .regex(/\d/, "Kata sandi wajib mengandung minimal satu angka.");

export const masukSchema = z.object({
  email: z
    .string()
    .min(1, "Email wajib diisi.")
    .email("Format email tidak valid."),
  password: z
    .string()
    .min(1, "Kata sandi wajib diisi."),
});

export const daftarSchema = z.object({
  nama: z
    .string()
    .min(2, "Nama minimal 2 karakter.")
    .max(100, "Nama maksimal 100 karakter."),
  email: z
    .string()
    .min(1, "Email wajib diisi.")
    .email("Format email tidak valid."),
  password: kataSandiBaruSchema,
});

export const lupaSandiSchema = z.object({
  email: z
    .string()
    .min(1, "Email wajib diisi.")
    .email("Format email tidak valid."),
});

export const aturUlangSandiSchema = z
  .object({
    password: kataSandiBaruSchema,
    konfirmasiPassword: z
      .string()
      .min(1, "Konfirmasi kata sandi wajib diisi."),
  })
  .refine((data) => data.password === data.konfirmasiPassword, {
    message: "Konfirmasi kata sandi tidak cocok.",
    path: ["konfirmasiPassword"],
  });

export type MasukInput = z.infer<typeof masukSchema>;
export type DaftarInput = z.infer<typeof daftarSchema>;
export type LupaSandiInput = z.infer<typeof lupaSandiSchema>;
export type AturUlangSandiInput = z.infer<typeof aturUlangSandiSchema>;
