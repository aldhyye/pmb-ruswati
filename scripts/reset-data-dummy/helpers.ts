import { formatUtcToYmd, parsePureUtcDate } from "@/lib/pregnancy";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Generator angka acak semu deterministik (Mulberry32).
 */
export function buatPrng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Menghasilkan UUID v4 deterministik dari prefix dan nomor urut.
 */
export function buatUuidDeterministik(prefix: string, index: number): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  const key = `pmb-ruswati-dummy:${prefix}:${index}`;
  for (let i = 0; i < key.length; i++) {
    const ch = key.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 16777619) >>> 0;
    h2 = Math.imul(h2 ^ (ch + i * 31), 2246822519) >>> 0;
  }
  const h3 = Math.imul(h1 ^ 0x9e3779b9, 0x85ebca6b) >>> 0;
  const h4 = Math.imul(h2 ^ 0xc2b2ae35, 0x27d4eb2f) >>> 0;

  const p1 = h1.toString(16).padStart(8, "0");
  const p2 = (h2 >>> 16).toString(16).padStart(4, "0");
  const p3 = (0x4000 | (h2 & 0x0fff)).toString(16).padStart(4, "0");
  const p4 = (0x8000 | ((h3 >>> 16) & 0x3fff)).toString(16).padStart(4, "0");
  const p5 =
    (h3 & 0xffff).toString(16).padStart(4, "0") +
    h4.toString(16).padStart(8, "0");

  return `${p1}-${p2}-${p3}-${p4}-${p5}`;
}

/**
 * Menambah atau mengurangi jumlah hari pada tanggal YYYY-MM-DD (aritmetika UTC).
 */
export function tambahHariYmd(ymd: string, deltaHari: number): string {
  const base = parsePureUtcDate(ymd);
  const target = new Date(base.getTime() + deltaHari * MS_PER_DAY);
  return formatUtcToYmd(target);
}

/**
 * Menghitung selisih hari (targetYmd - baseYmd) dalam bilangan bulat.
 */
export function selisihHariYmd(baseYmd: string, targetYmd: string): number {
  const base = parsePureUtcDate(baseYmd);
  const target = parsePureUtcDate(targetYmd);
  return Math.round((target.getTime() - base.getTime()) / MS_PER_DAY);
}

/**
 * Mengembalikan true jika tanggal adalah hari Minggu (UTC day === 0).
 */
export function adalahHariMinggu(ymd: string): boolean {
  return parsePureUtcDate(ymd).getUTCDay() === 0;
}

/**
 * Menggeser tanggal jika jatuh pada hari Minggu.
 */
export function geserDariMinggu(ymd: string, arah: 1 | -1 = 1): string {
  return adalahHariMinggu(ymd) ? tambahHariYmd(ymd, arah) : ymd;
}

/**
 * Membuat objek Date untuk tanggal YYYY-MM-DD pada jam WIB (UTC+7).
 */
export function buatTimestampWib(
  ymd: string,
  jamWib: number,
  menitWib: number,
): Date {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, jamWib - 7, menitWib, 0, 0));
}

/**
 * Menghasilkan daftar hari kerja (Senin-Sabtu) dari todayYmd - jumlahHariKeBelakang
 * sampai todayYmd - 1 (terurut lama -> baru).
 */
export function daftarHariKerjaLampau(
  todayYmd: string,
  jumlahHariKeBelakang: number,
): string[] {
  const hasil: string[] = [];
  for (let offset = jumlahHariKeBelakang; offset >= 1; offset--) {
    const ymd = tambahHariYmd(todayYmd, -offset);
    if (!adalahHariMinggu(ymd)) {
      hasil.push(ymd);
    }
  }
  return hasil;
}

/**
 * Menghasilkan daftar hari kerja (Senin-Sabtu) dari H+1 sampai H+maksHari.
 */
export function daftarHariKerjaMendatang(
  todayYmd: string,
  maksHari: number,
): string[] {
  const hasil: string[] = [];
  for (let offset = 1; offset <= maksHari; offset++) {
    const ymd = tambahHariYmd(todayYmd, offset);
    if (!adalahHariMinggu(ymd)) {
      hasil.push(ymd);
    }
  }
  return hasil;
}

/**
 * Menghitung tanggal lahir fiktif berdasarkan usia (tahun dan bulan) dari todayYmd.
 */
export function tanggalLahirDariUsia(
  todayYmd: string,
  tahun: number,
  bulan = 0,
  hari = 0,
): string {
  const [y, m, d] = todayYmd.split("-").map(Number);
  const dt = new Date(Date.UTC(y - tahun, m - 1 - bulan, d - hari));
  return formatUtcToYmd(dt);
}

/**
 * Pembulatan 1 angka desimal.
 */
export function bulat1(nilai: number): number {
  return Math.round(nilai * 10) / 10;
}
