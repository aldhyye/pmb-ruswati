import { z } from "zod";

export const JENIS_JANJI_ENUM = ["ANC", "IMUNISASI", "KB", "UMUM"] as const;
export type JenisJanji = (typeof JENIS_JANJI_ENUM)[number];

/**
 * Skema validasi tunggal untuk booking janji temu (dipakai bersama klien dan server).
 */
export const bookingJanjiSchema = z.object({
  jenis: z.enum(JENIS_JANJI_ENUM, {
    message: "Silakan pilih jenis pelayanan.",
  }),
  tanggal: z
    .string({
      message: "Silakan pilih tanggal kunjungan.",
    })
    .min(1, "Silakan pilih tanggal kunjungan.")
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal kunjungan tidak valid."),
  keluhan: z
    .string()
    .max(200, "Keluhan maksimal 200 karakter.")
    .optional()
    .or(z.literal("")),
});

export type BookingJanjiInput = z.infer<typeof bookingJanjiSchema>;

export interface BookingPayloadData {
  jenis: JenisJanji;
  tanggal: string;
  keluhan?: string;
}

/**
 * Serialisasi data booking ke FormData untuk transmisi yang aman dan teruji.
 */
export function bentukPayloadBooking(input: BookingPayloadData): FormData {
  const fd = new FormData();
  fd.append("jenis", input.jenis);
  fd.append("tanggal", input.tanggal);
  if (input.keluhan && input.keluhan.trim()) {
    fd.append("keluhan", input.keluhan.trim());
  }
  return fd;
}
