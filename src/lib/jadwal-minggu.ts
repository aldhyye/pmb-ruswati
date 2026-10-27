/**
 * Logika murni penentuan batas minggu dan format tampilan strip jadwal (Asia/Jakarta).
 * Minggu selalu dimulai hari Senin (ISO 8601).
 */

import { parsePureUtcDate, formatUtcToYmd } from "@/lib/pregnancy";

export interface BatasMingguResult {
  seninYmd: string;
  mingguYmd: string;
  daftarHari: string[]; // 7 hari: Senin s/d Minggu (YYYY-MM-DD)
  prevMingguYmd: string; // Senin minggu sebelumnya
  nextMingguYmd: string; // Senin minggu berikutnya
  labelRentangMinggu: string; // Contoh: "26 Okt - 01 Nov 2026"
}

export interface DaySummaryItem {
  tanggal: string; // YYYY-MM-DD
  namaHari: string; // Sen, Sel, Rab, Kam, Jum, Sab, Min
  tanggalNo: number; // 1 - 31
  bulanSingkat: string; // Jan, Feb, ...
  terisi: number;
  kuotaHarian: number;
  isTutup: boolean;
  alasanTutup?: string | null;
  isLiburMingguan: boolean;
  isHariIni: boolean;
  isTerpilih: boolean;
  totalJanji: number;
  menunggu: number;
}

const NAMA_HARI_SENIN_MIN: string[] = [
  "Sen",
  "Sel",
  "Rab",
  "Kam",
  "Jum",
  "Sab",
  "Min",
];

const NAMA_BULAN_PENDEK: string[] = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agt",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

/**
 * Menghitung rentang hari Senin sampai Minggu untuk tanggal tertentu.
 */
export function hitungBatasMinggu(ymd: string): BatasMingguResult {
  const d = parsePureUtcDate(ymd);
  const rawDay = d.getUTCDay(); // 0 = Minggu, 1 = Senin, ..., 6 = Sabtu
  const isoDay = rawDay === 0 ? 7 : rawDay; // 1 = Senin, 7 = Minggu

  const diffToMonday = isoDay - 1;
  const MS_PER_DAY = 24 * 60 * 60 * 1000;

  const seninDate = new Date(d.getTime() - diffToMonday * MS_PER_DAY);
  const seninYmd = formatUtcToYmd(seninDate);

  const daftarHari: string[] = [];
  for (let i = 0; i < 7; i++) {
    const cur = new Date(seninDate.getTime() + i * MS_PER_DAY);
    daftarHari.push(formatUtcToYmd(cur));
  }

  const mingguDate = new Date(seninDate.getTime() + 6 * MS_PER_DAY);
  const mingguYmd = formatUtcToYmd(mingguDate);

  const prevMingguDate = new Date(seninDate.getTime() - 7 * MS_PER_DAY);
  const prevMingguYmd = formatUtcToYmd(prevMingguDate);

  const nextMingguDate = new Date(seninDate.getTime() + 7 * MS_PER_DAY);
  const nextMingguYmd = formatUtcToYmd(nextMingguDate);

  const sDay = String(seninDate.getUTCDate()).padStart(2, "0");
  const sMon = NAMA_BULAN_PENDEK[seninDate.getUTCMonth()];
  const sYr = seninDate.getUTCFullYear();

  const mDay = String(mingguDate.getUTCDate()).padStart(2, "0");
  const mMon = NAMA_BULAN_PENDEK[mingguDate.getUTCMonth()];
  const mYr = mingguDate.getUTCFullYear();

  let labelRentangMinggu: string;
  if (sYr !== mYr) {
    labelRentangMinggu = `${sDay} ${sMon} ${sYr} - ${mDay} ${mMon} ${mYr}`;
  } else if (sMon !== mMon) {
    labelRentangMinggu = `${sDay} ${sMon} - ${mDay} ${mMon} ${mYr}`;
  } else {
    labelRentangMinggu = `${sDay} - ${mDay} ${mMon} ${mYr}`;
  }

  return {
    seninYmd,
    mingguYmd,
    daftarHari,
    prevMingguYmd,
    nextMingguYmd,
    labelRentangMinggu,
  };
}

/**
 * Format satu item hari untuk strip jadwal mingguan.
 */
export function formatDayItem(
  ymd: string,
  index0to6: number,
  todayYmd: string,
  selectedYmd: string,
): {
  tanggal: string;
  namaHari: string;
  tanggalNo: number;
  bulanSingkat: string;
  isHariIni: boolean;
  isTerpilih: boolean;
} {
  const d = parsePureUtcDate(ymd);
  return {
    tanggal: ymd,
    namaHari: NAMA_HARI_SENIN_MIN[index0to6] || "Hari",
    tanggalNo: d.getUTCDate(),
    bulanSingkat: NAMA_BULAN_PENDEK[d.getUTCMonth()] || "",
    isHariIni: ymd === todayYmd,
    isTerpilih: ymd === selectedYmd,
  };
}
