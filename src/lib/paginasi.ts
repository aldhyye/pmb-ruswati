/**
 * Logika murni penomoran halaman (paginasi) PMB Ruswati.
 */

export interface HitungPaginasiInput {
  total: number;
  halaman?: number | string | null;
  ukuran?: number | string | null;
}

export interface PaginasiResult {
  halaman: number;
  totalHalaman: number;
  dari: number;
  sampai: number;
  skip: number;
  take: number;
  total: number;
}

export const UKURAN_HALAMAN_BARIS = 10;
export const UKURAN_HALAMAN_KARTU = 5;
export const DEFAULT_UKURAN_HALAMAN = UKURAN_HALAMAN_BARIS;
export const MAKS_UKURAN_HALAMAN = 50;

/**
 * Parsing parameter halaman menjadi bilangan bulat >= 1.
 * Nilai yang rusak (NaN, string acak, angka negatif/0) kembali ke 1.
 */
export function parseHalaman(param: unknown): number {
  if (typeof param === "number") {
    if (isNaN(param) || !isFinite(param) || param < 1) return 1;
    return Math.floor(param);
  }
  if (typeof param === "string") {
    const parsed = parseInt(param.trim(), 10);
    if (isNaN(parsed) || parsed < 1) return 1;
    return parsed;
  }
  return 1;
}

/**
 * Parsing dan jepit ukuran halaman di server maksimal 50.
 */
export function parseUkuran(
  param: unknown,
  fallback = DEFAULT_UKURAN_HALAMAN,
): number {
  let val = fallback;
  if (typeof param === "number") {
    val = isNaN(param) || param < 1 ? fallback : Math.floor(param);
  } else if (typeof param === "string") {
    const parsed = parseInt(param.trim(), 10);
    val = isNaN(parsed) || parsed < 1 ? fallback : parsed;
  }
  return Math.min(Math.max(1, val), MAKS_UKURAN_HALAMAN);
}

/**
 * Hitung offset (skip/take), range dari-sampai, serta halaman yang dijepit ke batas yang valid.
 */
export function hitungPaginasi({
  total,
  halaman,
  ukuran = DEFAULT_UKURAN_HALAMAN,
}: HitungPaginasiInput): PaginasiResult {
  const safeTotal = Math.max(0, Math.floor(total || 0));
  const take = parseUkuran(ukuran);

  if (safeTotal === 0) {
    return {
      halaman: 1,
      totalHalaman: 1,
      dari: 0,
      sampai: 0,
      skip: 0,
      take,
      total: 0,
    };
  }

  const totalHalaman = Math.max(1, Math.ceil(safeTotal / take));
  const rawHalaman = parseHalaman(halaman);
  const clampedHalaman = Math.min(Math.max(1, rawHalaman), totalHalaman);

  const skip = (clampedHalaman - 1) * take;
  const dari = skip + 1;
  const sampai = Math.min(safeTotal, skip + take);

  return {
    halaman: clampedHalaman,
    totalHalaman,
    dari,
    sampai,
    skip,
    take,
    total: safeTotal,
  };
}
