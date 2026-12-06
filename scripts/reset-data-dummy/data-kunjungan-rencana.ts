import type { StatusAkseptor, StatusTd } from "@/generated/prisma/client";
import type { ResepObatInput } from "./stok-allocator";

export interface ProfilIbuHamil {
  hphtOffsetHari: number;
  bbAwalKg: number;
  tbCm: number;
  lilaCm: number;
  statusTd: StatusTd;
  sistolik: number;
  diastolik: number;
  hariKunjunganOffset: number[];
}

export const PROFIL_IBU_HAMIL: ProfilIbuHamil[] = [
  // Trimester 1 - IMT Kurus (< 18.5)
  { hphtOffsetHari: 70, bbAwalKg: 42.5, tbCm: 158, lilaCm: 24.0, statusTd: "T1", sistolik: 108, diastolik: 70, hariKunjunganOffset: [26, 5] },
  // Trimester 1 - Normal
  { hphtOffsetHari: 84, bbAwalKg: 53.0, tbCm: 156, lilaCm: 25.0, statusTd: "T2", sistolik: 112, diastolik: 74, hariKunjunganOffset: [32, 8] },
  // Trimester 2 - KEK (LiLA < 23.5 cm)
  { hphtOffsetHari: 140, bbAwalKg: 48.0, tbCm: 155, lilaCm: 22.0, statusTd: "T3", sistolik: 110, diastolik: 72, hariKunjunganOffset: [38, 21, 4] },
  // Trimester 2 - IMT Gemuk/Obesitas (> 25.0)
  { hphtOffsetHari: 168, bbAwalKg: 71.0, tbCm: 158, lilaCm: 29.5, statusTd: "T4", sistolik: 126, diastolik: 82, hariKunjunganOffset: [40, 23, 6] },
  // Trimester 2 - Normal
  { hphtOffsetHari: 182, bbAwalKg: 56.5, tbCm: 157, lilaCm: 25.5, statusTd: "T2", sistolik: 116, diastolik: 76, hariKunjunganOffset: [36, 19, 3] },
  // Trimester 3 - Normal
  { hphtOffsetHari: 224, bbAwalKg: 62.0, tbCm: 159, lilaCm: 26.5, statusTd: "T3", sistolik: 120, diastolik: 78, hariKunjunganOffset: [35, 18, 2] },
  // Trimester 3 - HPL <= 3 minggu ke depan (~14 hari ke depan)
  { hphtOffsetHari: 266, bbAwalKg: 65.5, tbCm: 156, lilaCm: 27.0, statusTd: "T5", sistolik: 122, diastolik: 80, hariKunjunganOffset: [33, 15, 1] },
  // Trimester 3 - Normal
  { hphtOffsetHari: 238, bbAwalKg: 63.0, tbCm: 160, lilaCm: 26.0, statusTd: "T4", sistolik: 118, diastolik: 76, hariKunjunganOffset: [31, 14, 2] },
];

export interface RencanaImunisasi {
  offsetHari: number;
  doses: Array<{ jenisVaksin: string; dosisKe: number }>;
  bbKg: number;
  tbCm: number;
  lkCm: number;
  berikutnyaDeltaHari: number | null;
  beriSirup?: boolean;
  beriVitA?: "VITA_BIRU" | "VITA_MERAH";
}

export const RENCANA_IMUNISASI_PER_ANAK: RencanaImunisasi[][] = [
  [
    { offsetHari: 38, doses: [{ jenisVaksin: "BCG", dosisKe: 1 }, { jenisVaksin: "Polio tetes (OPV)", dosisKe: 1 }], bbKg: 4.5, tbCm: 54.5, lkCm: 37.0, berikutnyaDeltaHari: null },
    { offsetHari: 9, doses: [{ jenisVaksin: "DPT-HB-Hib", dosisKe: 1 }, { jenisVaksin: "Polio tetes (OPV)", dosisKe: 2 }], bbKg: 5.4, tbCm: 57.5, lkCm: 39.0, berikutnyaDeltaHari: 19, beriSirup: true },
  ],
  [
    { offsetHari: 35, doses: [{ jenisVaksin: "DPT-HB-Hib", dosisKe: 2 }, { jenisVaksin: "PCV", dosisKe: 2 }], bbKg: 6.2, tbCm: 61.0, lkCm: 40.5, berikutnyaDeltaHari: null, beriSirup: true },
    { offsetHari: 7, doses: [{ jenisVaksin: "DPT-HB-Hib", dosisKe: 3 }, { jenisVaksin: "Polio suntik (IPV)", dosisKe: 1 }], bbKg: 6.9, tbCm: 63.5, lkCm: 41.5, berikutnyaDeltaHari: 21, beriSirup: true },
  ],
  [
    { offsetHari: 36, doses: [{ jenisVaksin: "Rotavirus", dosisKe: 2 }, { jenisVaksin: "PCV", dosisKe: 2 }], bbKg: 7.8, tbCm: 67.0, lkCm: 43.0, berikutnyaDeltaHari: null },
    { offsetHari: 11, doses: [{ jenisVaksin: "Rotavirus", dosisKe: 3 }], bbKg: 8.3, tbCm: 69.0, lkCm: 43.8, berikutnyaDeltaHari: 14, beriVitA: "VITA_BIRU" },
  ],
  [
    { offsetHari: 34, doses: [{ jenisVaksin: "Campak-Rubella (MR)", dosisKe: 1 }], bbKg: 8.7, tbCm: 71.5, lkCm: 44.5, berikutnyaDeltaHari: null, beriVitA: "VITA_BIRU" },
    { offsetHari: 6, doses: [{ jenisVaksin: "Polio suntik (IPV)", dosisKe: 2 }], bbKg: 9.1, tbCm: 73.0, lkCm: 45.0, berikutnyaDeltaHari: 25 },
  ],
  [
    { offsetHari: 37, doses: [{ jenisVaksin: "PCV", dosisKe: 3 }], bbKg: 9.8, tbCm: 76.0, lkCm: 45.8, berikutnyaDeltaHari: null, beriVitA: "VITA_MERAH" },
    { offsetHari: 12, doses: [{ jenisVaksin: "DPT-HB-Hib", dosisKe: 4 }], bbKg: 10.1, tbCm: 77.2, lkCm: 46.2, berikutnyaDeltaHari: 10, beriSirup: true },
  ],
  [
    { offsetHari: 39, doses: [{ jenisVaksin: "Campak-Rubella (MR)", dosisKe: 1 }], bbKg: 10.4, tbCm: 78.5, lkCm: 46.4, berikutnyaDeltaHari: null },
    { offsetHari: 10, doses: [{ jenisVaksin: "PCV", dosisKe: 3 }], bbKg: 10.7, tbCm: 79.5, lkCm: 46.8, berikutnyaDeltaHari: 17, beriVitA: "VITA_MERAH" },
  ],
  // Anak ke-7: jadwal kontrol terakhir sudah TERLEWAT (overdue #1)
  [
    { offsetHari: 43, doses: [{ jenisVaksin: "DPT-HB-Hib", dosisKe: 4 }], bbKg: 11.1, tbCm: 81.0, lkCm: 47.0, berikutnyaDeltaHari: null },
    { offsetHari: 31, doses: [{ jenisVaksin: "Campak-Rubella (MR)", dosisKe: 2 }], bbKg: 11.3, tbCm: 81.6, lkCm: 47.2, berikutnyaDeltaHari: -3 },
  ],
];

export interface RencanaKb {
  pasienIndex: number;
  metode: string;
  statusAkseptor: StatusAkseptor;
  offsetHari: number;
  sistolik: number;
  diastolik: number;
  bbKg: number;
  resep?: ResepObatInput;
}

export const RENCANA_KB: RencanaKb[] = [
  { pasienIndex: 0, metode: "Suntik 1 bulan", statusAkseptor: "ULANG", offsetHari: 36, sistolik: 116, diastolik: 76, bbKg: 54.0, resep: { kodeObat: "KB_1BLN", jumlahNilai: "1", satuanInput: "Vial", aturanPakai: "Injeksi IM 1x per 28 hari" } },
  { pasienIndex: 0, metode: "Suntik 1 bulan", statusAkseptor: "ULANG", offsetHari: 8, sistolik: 118, diastolik: 76, bbKg: 54.4, resep: { kodeObat: "KB_1BLN", jumlahNilai: "1", satuanInput: "Vial", aturanPakai: "Injeksi IM 1x per 28 hari" } },
  { pasienIndex: 1, metode: "Suntik 3 bulan", statusAkseptor: "ULANG", offsetHari: 12, sistolik: 120, diastolik: 78, bbKg: 58.2, resep: { kodeObat: "KB_3BLN", jumlahNilai: "1", satuanInput: "Vial", aturanPakai: "Injeksi IM 1x per 12 minggu" } },
  { pasienIndex: 2, metode: "Pil", statusAkseptor: "BARU", offsetHari: 37, sistolik: 112, diastolik: 74, bbKg: 51.0, resep: { kodeObat: "PIL_KB", jumlahNilai: "1", satuanInput: "Strip", aturanPakai: "1x1 tablet tiap hari pada jam yang sama" } },
  { pasienIndex: 2, metode: "Pil", statusAkseptor: "ULANG", offsetHari: 9, sistolik: 114, diastolik: 74, bbKg: 51.3, resep: { kodeObat: "PIL_KB", jumlahNilai: "1", satuanInput: "Strip", aturanPakai: "1x1 tablet tiap hari pada jam yang sama" } },
  { pasienIndex: 3, metode: "Implan", statusAkseptor: "GANTI_CARA", offsetHari: 22, sistolik: 118, diastolik: 78, bbKg: 57.5, resep: { kodeObat: "PCT_TAB", jumlahNilai: "6", satuanInput: "Tablet", aturanPakai: "3x1 tablet bila nyeri pascapemasangan" } },
  { pasienIndex: 4, metode: "IUD", statusAkseptor: "BARU", offsetHari: 28, sistolik: 122, diastolik: 80, bbKg: 60.0, resep: { kodeObat: "IBUPROFEN", jumlahNilai: "6", satuanInput: "Tablet", aturanPakai: "3x1 tablet sesudah makan bila kram" } },
  { pasienIndex: 5, metode: "Kondom", statusAkseptor: "ULANG", offsetHari: 33, sistolik: 114, diastolik: 72, bbKg: 55.0, resep: { kodeObat: "KONDOM", jumlahNilai: "1", satuanInput: "Box", aturanPakai: "Digunakan setiap berhubungan" } },
  { pasienIndex: 5, metode: "Kondom", statusAkseptor: "ULANG", offsetHari: 6, sistolik: 116, diastolik: 74, bbKg: 55.2, resep: { kodeObat: "KONDOM", jumlahNilai: "1", satuanInput: "Box", aturanPakai: "Digunakan setiap berhubungan" } },
  // Dewasa perempuan #1: kunjungan -34 hari -> tanggalKembali -6 hari (TERLEWAT / overdue #2)
  { pasienIndex: 6, metode: "Suntik 1 bulan", statusAkseptor: "ULANG", offsetHari: 34, sistolik: 120, diastolik: 80, bbKg: 59.0, resep: { kodeObat: "KB_1BLN", jumlahNilai: "1", satuanInput: "Vial", aturanPakai: "Injeksi IM 1x per 28 hari" } },
  // Dewasa perempuan #2: kunjungan -20 hari -> tanggalKembali +8 hari (kontrol 1-2 minggu ke depan)
  { pasienIndex: 7, metode: "Pil", statusAkseptor: "ULANG", offsetHari: 20, sistolik: 118, diastolik: 76, bbKg: 56.5, resep: { kodeObat: "PIL_KB", jumlahNilai: "1", satuanInput: "Strip", aturanPakai: "1x1 tablet tiap malam" } },
  // Dewasa perempuan #3: CABUT -> tanggalKembali null
  { pasienIndex: 8, metode: "Implan", statusAkseptor: "CABUT", offsetHari: 16, sistolik: 124, diastolik: 80, bbKg: 61.0 },
];
