import { parsePureUtcDate, getTodayJakartaYmd } from "@/lib/pregnancy";
import type { HasilKehamilan } from "@/lib/pregnancy-history-utils";

export interface GpaResult {
  g: number;
  p: number;
  a: number;
  formatted: string;
}

/**
 * Hitung status Gravida, Para, Abortus (GPA) secara murni:
 * - P = jumlah riwayat Lahir hidup + Lahir mati (kembar dihitung satu persalinan)
 * - A = jumlah riwayat Keguguran
 * - G = P + A + (sedangHamil ? 1 : 0)
 */
export function hitungGpa(
  riwayat: { hasil: HasilKehamilan | string; kembar?: boolean }[],
  sedangHamil: boolean,
): GpaResult {
  let p = 0;
  let a = 0;

  for (const item of riwayat) {
    if (item.hasil === "LAHIR_HIDUP" || item.hasil === "LAHIR_MATI") {
      p += 1; // Kehamilan kembar tetap dihitung satu persalinan
    } else if (item.hasil === "KEGUGURAN") {
      a += 1;
    }
  }

  const g = p + a + (sedangHamil ? 1 : 0);

  return {
    g,
    p,
    a,
    formatted: `G${g} P${p} A${a}`,
  };
}

/**
 * Cek apakah pasien sedang hamil:
 * sedangHamil = ANC terakhir pasien punya HPL >= (hari ini zona Asia/Jakarta dikurangi 14 hari).
 */
export function isSedangHamil(
  lastHpl: Date | string | null | undefined,
  referenceTodayJakartaYmd?: string,
): boolean {
  if (!lastHpl) return false;

  const todayYmd = referenceTodayJakartaYmd || getTodayJakartaYmd();
  const [refY, refM, refD] = todayYmd.split("-").map(Number);
  if (isNaN(refY) || isNaN(refM) || isNaN(refD)) return false;

  // Tanggal hari ini zona Asia/Jakarta dikurangi 14 hari (jam 00:00:00 UTC)
  const thresholdDate = new Date(Date.UTC(refY, refM - 1, refD - 14));
  const hplDate = parsePureUtcDate(lastHpl);

  if (isNaN(hplDate.getTime())) return false;

  return hplDate >= thresholdDate;
}
