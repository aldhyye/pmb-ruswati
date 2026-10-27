/**
 * Logika murni pengelolaan periode dan rentang tanggal PMB Ruswati.
 */

import { parsePureUtcDate, getTodayJakartaYmd, formatUtcToYmd } from "@/lib/pregnancy";

export { getTodayJakartaYmd, parsePureUtcDate, formatUtcToYmd };

export type PresetPeriode =
  | "hari-ini"
  | "7-hari"
  | "30-hari"
  | "bulan-ini"
  | "bulan-lalu"
  | "3-bulan"
  | "tahun-ini";

export interface PeriodeRentang {
  dari: string;
  sampai: string;
}

export interface ParsePeriodeResult {
  dari?: string;
  sampai?: string;
  pesanGalat?: string;
}

const YMD_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Validasi apakah string adalah format tanggal YYYY-MM-DD yang benar secara kalender.
 */
export function isValidYmd(ymd?: string | null): boolean {
  if (!ymd || typeof ymd !== "string" || !YMD_REGEX.test(ymd)) return false;
  const [y, m, d] = ymd.split("-").map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const testDate = new Date(Date.UTC(y, m - 1, d));
  return (
    testDate.getUTCFullYear() === y &&
    testDate.getUTCMonth() === m - 1 &&
    testDate.getUTCDate() === d
  );
}

/**
 * Parsing parameter periode dari URL searchParams atau Record.
 */
export function parsePeriode(
  params: URLSearchParams | Record<string, string | string[] | undefined>,
): ParsePeriodeResult {
  let rawDari: string | undefined;
  let rawSampai: string | undefined;

  if (params instanceof URLSearchParams) {
    rawDari = params.get("dari") || undefined;
    rawSampai = params.get("sampai") || undefined;
  } else {
    const d = params.dari;
    const s = params.sampai;
    rawDari = Array.isArray(d) ? d[0] : d;
    rawSampai = Array.isArray(s) ? s[0] : s;
  }

  if (!rawDari && !rawSampai) {
    return {};
  }

  const validDari = isValidYmd(rawDari);
  const validSampai = isValidYmd(rawSampai);

  if (rawDari && !validDari) {
    return { pesanGalat: "Format tanggal awal (dari) tidak valid" };
  }
  if (rawSampai && !validSampai) {
    return { pesanGalat: "Format tanggal akhir (sampai) tidak valid" };
  }

  if (rawDari && rawSampai && rawDari > rawSampai) {
    return { pesanGalat: "Tanggal awal tidak boleh melebihi tanggal akhir" };
  }

  return {
    dari: rawDari,
    sampai: rawSampai,
  };
}

/**
 * Dapatkan rentang tanggal YYYY-MM-DD untuk satu bulan tertentu (1-12).
 */
export function bulanKe(tahun: number, bulan: number): PeriodeRentang {
  const safeYear = Math.floor(tahun);
  const safeMonth = Math.min(Math.max(1, Math.floor(bulan)), 12);
  const lastDay = new Date(Date.UTC(safeYear, safeMonth, 0)).getUTCDate();

  const mm = String(safeMonth).padStart(2, "0");
  const dd = String(lastDay).padStart(2, "0");

  return {
    dari: `${safeYear}-${mm}-01`,
    sampai: `${safeYear}-${mm}-${dd}`,
  };
}

/**
 * Dapatkan rentang tanggal preset (hari-ini, 7-hari, 30-hari, bulan-ini, bulan-lalu, tahun-ini).
 */
export function presetPeriode(
  nama: PresetPeriode,
  hariIniJakarta?: string,
): PeriodeRentang {
  const todayYmd = hariIniJakarta || getTodayJakartaYmd();
  const [y, m, d] = todayYmd.split("-").map(Number);

  switch (nama) {
    case "hari-ini":
      return { dari: todayYmd, sampai: todayYmd };

    case "7-hari": {
      const past7 = new Date(Date.UTC(y, m - 1, d - 6));
      return { dari: formatUtcToYmd(past7), sampai: todayYmd };
    }

    case "30-hari": {
      const past30 = new Date(Date.UTC(y, m - 1, d - 29));
      return { dari: formatUtcToYmd(past30), sampai: todayYmd };
    }

    case "bulan-ini":
      return bulanKe(y, m);

    case "bulan-lalu": {
      const prevMonth = m === 1 ? 12 : m - 1;
      const prevYear = m === 1 ? y - 1 : y;
      return bulanKe(prevYear, prevMonth);
    }

    case "3-bulan": {
      const startMonth = m <= 2 ? m + 10 : m - 2;
      const startYear = m <= 2 ? y - 1 : y;
      const startRentang = bulanKe(startYear, startMonth);
      const endRentang = bulanKe(y, m);
      return {
        dari: startRentang.dari,
        sampai: endRentang.sampai,
      };
    }

    case "tahun-ini":
      return {
        dari: `${y}-01-01`,
        sampai: `${y}-12-31`,
      };
  }
}

/**
 * (a) Batas hari untuk tanggal murni tanpa jam (seperti MedicalRecord.tanggal).
 * Menggunakan perbandingan gte dan lte dengan parsePureUtcDate.
 */
export function rentangTanggalMurni(
  dari?: string,
  sampai?: string,
): { gte?: Date; lte?: Date } {
  const result: { gte?: Date; lte?: Date } = {};
  if (dari && isValidYmd(dari)) {
    result.gte = parsePureUtcDate(dari);
  }
  if (sampai && isValidYmd(sampai)) {
    result.lte = parsePureUtcDate(sampai);
  }
  return result;
}

/**
 * (b) Batas hari untuk waktu nyata seperti StockMovement.createdAt (disimpan UTC).
 * 00:00:00 WIB = 17:00:00 UTC hari kalender sebelumnya.
 * Rentang setengah terbuka: [awal dari pukul 00:00 WIB, awal hari setelah sampai pukul 00:00 WIB) dalam UTC.
 */
export function batasHariWib(
  dari: string,
  sampai: string,
): { gte: Date; lt: Date } {
  const [y1, m1, d1] = dari.split("-").map(Number);
  const startUtc = new Date(Date.UTC(y1, m1 - 1, d1, -7, 0, 0, 0));

  const [y2, m2, d2] = sampai.split("-").map(Number);
  const endUtc = new Date(Date.UTC(y2, m2 - 1, d2 + 1, -7, 0, 0, 0));

  return {
    gte: startUtc,
    lt: endUtc,
  };
}
