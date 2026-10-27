import { getTodayJakartaYmd, isValidYmd, bulanKe, batasHariWib } from "@/lib/periode";
import type { LaporanFilter, PeriodeResolved } from "./types";

const NAMA_BULAN = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

/**
 * Format string YYYY-MM menjadi label bulan Indonesia (contoh: "Oktober 2026").
 */
export function formatLabelBulan(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  if (isNaN(y) || isNaN(m) || m < 1 || m > 12) {
    return ym;
  }
  return `${NAMA_BULAN[m - 1]} ${y}`;
}

/**
 * Mendapatkan bulan berjalan dalam zona Asia/Jakarta format "YYYY-MM".
 */
export function dapatkanBulanBerjalanWib(todayYmd?: string): string {
  const ref = todayYmd || getTodayJakartaYmd();
  return ref.slice(0, 7);
}

/**
 * Mengubah filter laporan menjadi rentang tanggal dan label periode yang terdefinisi rapi.
 * Default: Bulan berjalan Asia/Jakarta.
 */
export function selesaikanPeriodeLaporan(
  filter: LaporanFilter,
  todayYmd?: string,
): PeriodeResolved {
  const today = todayYmd || getTodayJakartaYmd();
  const [currY] = today.split("-").map(Number);
  const tipe = filter.periodeTipe || "bulan";

  if (tipe === "tahun") {
    const rawTahun = filter.tahun;
    const tahun =
      typeof rawTahun === "number" && rawTahun >= 2020 && rawTahun <= 2040
        ? rawTahun
        : currY;
    const dari = `${tahun}-01-01`;
    const sampai = `${tahun}-12-31`;
    const batas = batasHariWib(dari, sampai);
    return {
      label: `Tahun ${tahun}`,
      slug: `${tahun}`,
      dari,
      sampai,
      awalUtc: batas.gte,
      akhirUtc: batas.lt,
    };
  }

  if (tipe === "rentang") {
    const validDari = isValidYmd(filter.dari) ? filter.dari! : today;
    const validSampai = isValidYmd(filter.sampai) ? filter.sampai! : today;
    const dari = validDari <= validSampai ? validDari : validSampai;
    const sampai = validDari <= validSampai ? validSampai : validDari;
    const batas = batasHariWib(dari, sampai);
    return {
      label: `${dari} s/d ${sampai}`,
      slug: `${dari}_sd_${sampai}`,
      dari,
      sampai,
      awalUtc: batas.gte,
      akhirUtc: batas.lt,
    };
  }

  // Bawaan: Tipe bulan
  const rawBulan = filter.bulan;
  let ym = dapatkanBulanBerjalanWib(today);
  if (rawBulan && /^\d{4}-\d{2}$/.test(rawBulan)) {
    const [y, m] = rawBulan.split("-").map(Number);
    if (y >= 2020 && y <= 2040 && m >= 1 && m <= 12) {
      ym = rawBulan;
    }
  }

  const [y, m] = ym.split("-").map(Number);
  const rentangBulan = bulanKe(y, m);
  const batas = batasHariWib(rentangBulan.dari, rentangBulan.sampai);

  return {
    label: `${NAMA_BULAN[m - 1]} ${y}`,
    slug: ym,
    dari: rentangBulan.dari,
    sampai: rentangBulan.sampai,
    awalUtc: batas.gte,
    akhirUtc: batas.lt,
  };
}
