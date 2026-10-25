import { z } from "zod";

/**
 * Preprocessor untuk mengubah string kosong (""), spasi kosong, dan null menjadi undefined.
 */
export function emptyToUndefined(val: unknown): unknown {
  if (val === "" || val === null || val === undefined) return undefined;
  if (typeof val === "string" && val.trim() === "") return undefined;
  return val;
}

/**
 * Helper validasi tanggal opsional (format YYYY-MM-DD).
 * Menggunakan z.preprocess untuk membersihkan nilai kosong tanpa union,
 * sehingga pesan validasi Bahasa Indonesia selalu tampil secara konsisten.
 */
export function optionalDate(
  customMessage = "Pilih tanggal dari kalender atau tekan salah satu pintasan di bawah.",
) {
  return z.preprocess(
    (val) => {
      const clean = emptyToUndefined(val);
      if (clean === undefined) return undefined;
      if (clean instanceof Date && !isNaN(clean.getTime())) {
        const year = clean.getFullYear();
        const month = String(clean.getMonth() + 1).padStart(2, "0");
        const day = String(clean.getDate()).padStart(2, "0");
        return `${year}-${month}-${day}`;
      }
      if (typeof clean !== "string") {
        return String(clean);
      }
      return clean.trim();
    },
    z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, customMessage)
      .optional(),
  ) as unknown as z.ZodType<string | undefined, string | undefined>;
}

/**
 * Helper validasi teks opsional dengan batas panjang karakter.
 */
export function optionalText(
  maxLength = 1000,
  maxMsg = `Maksimal ${maxLength} karakter.`,
) {
  return z.preprocess(
    (val) => {
      const clean = emptyToUndefined(val);
      return clean === undefined ? undefined : String(clean).trim();
    },
    z.string().max(maxLength, maxMsg).optional(),
  ) as unknown as z.ZodType<string | undefined, string | undefined>;
}

/**
 * Helper validasi enum opsional.
 */
export function optionalEnum<U extends string, T extends readonly [U, ...U[]]>(
  values: T,
  msg?: string,
) {
  return z.preprocess(
    emptyToUndefined,
    z.enum(values as unknown as [string, ...string[]], { message: msg }).optional(),
  ) as unknown as z.ZodType<T[number] | undefined, T[number] | undefined>;
}

/**
 * Helper validasi angka opsional yang mendukung koma desimal dan pembersihan nilai kosong.
 * Nilai "", null, dan undefined diubah menjadi undefined sehingga lolos .optional().
 */
export function optionalNumber(
  min?: number,
  max?: number,
  msg?: string,
  isInteger = false,
) {
  const defaultMsg =
    min !== undefined && max !== undefined
      ? `Isi angka antara ${min} dan ${max}.`
      : min !== undefined && min > 0
        ? "Isi angka lebih dari 0."
        : min !== undefined && min === 0
          ? "Isi angka 0 atau lebih."
          : "Format angka tidak valid.";

  const finalMsg = msg || defaultMsg;

  return z.preprocess(
    (val) => {
      const clean = emptyToUndefined(val);
      if (clean === undefined) return undefined;
      const str = String(clean).replace(",", ".");
      const num = Number(str);
      return isNaN(num) ? clean : num;
    },
    z
      .number({ message: finalMsg })
      .refine(
        (n) => {
          if (isInteger && !Number.isInteger(n)) return false;
          if (min !== undefined && n < min) return false;
          if (max !== undefined && n > max) return false;
          return true;
        },
        finalMsg,
      )
      .optional()
      .nullable(),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ) as unknown as z.ZodOptional<z.ZodType<number | null | undefined, any>>;
}

/**
 * Mengumpulkan semua pesan error (klien dan server) untuk ditampilkan di alert ringkasan form.
 * Menelusuri objek FieldErrors dari react-hook-form secara rekursif termasuk array dan objek tersarang.
 */
export function extractAlertErrors(
  fieldErrors: Record<string, unknown>,
  serverErrors: string[] = [],
): string[] {
  const clientErrors: string[] = [];
  const walk = (obj: unknown) => {
    if (!obj || typeof obj !== "object") return;
    const record = obj as Record<string, unknown>;
    if (typeof record.message === "string" && record.message.trim() !== "") {
      clientErrors.push(record.message);
    }
    for (const key of Object.keys(record)) {
      if (key !== "ref" && typeof record[key] === "object") {
        walk(record[key]);
      }
    }
  };
  walk(fieldErrors);
  return Array.from(new Set([...serverErrors, ...clientErrors]));
}

