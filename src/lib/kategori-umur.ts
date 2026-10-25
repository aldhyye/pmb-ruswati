import { hitungUsia } from "@/lib/usia";

export type KategoriUmur = "balita" | "anak" | "remaja" | "dewasa" | "lansia";

export interface KategoriUmurOption {
  id: KategoriUmur;
  label: string;
  rentangLabel: string;
  minTahun: number;
  maxTahun: number | null;
}

export const DAFTAR_KATEGORI_UMUR: KategoriUmurOption[] = [
  {
    id: "balita",
    label: "Balita (0-4 tahun)",
    rentangLabel: "0-4 tahun",
    minTahun: 0,
    maxTahun: 4,
  },
  {
    id: "anak",
    label: "Anak-anak (5-11 tahun)",
    rentangLabel: "5-11 tahun",
    minTahun: 5,
    maxTahun: 11,
  },
  {
    id: "remaja",
    label: "Remaja (12-17 tahun)",
    rentangLabel: "12-17 tahun",
    minTahun: 12,
    maxTahun: 17,
  },
  {
    id: "dewasa",
    label: "Dewasa (18-59 tahun)",
    rentangLabel: "18-59 tahun",
    minTahun: 18,
    maxTahun: 59,
  },
  {
    id: "lansia",
    label: "Lansia (60 tahun ke atas)",
    rentangLabel: "60+ tahun",
    minTahun: 60,
    maxTahun: null,
  },
];

/**
 * Validasi dan parsing parameter URL kategori umur.
 * Mengembalikan null bila nilai tidak dikenal atau kosong.
 */
export function parseKategoriUmur(val?: string | null): KategoriUmur | null {
  if (!val) return null;
  const s = val.trim().toLowerCase();
  if (
    s === "balita" ||
    s === "anak" ||
    s === "remaja" ||
    s === "dewasa" ||
    s === "lansia"
  ) {
    return s as KategoriUmur;
  }
  return null;
}

/**
 * Dapatkan informasi rentang tahun untuk satu kategori umur tertentu.
 */
export function rentangTahun(kategori: KategoriUmur): {
  minTahun: number;
  maxTahun: number | null;
  label: string;
} {
  const item = DAFTAR_KATEGORI_UMUR.find((k) => k.id === kategori);
  if (item) {
    return {
      minTahun: item.minTahun,
      maxTahun: item.maxTahun,
      label: item.label,
    };
  }
  return { minTahun: 0, maxTahun: null, label: "Semua" };
}

/**
 * Fungsi murni untuk mengelompokkan kategori umur pasien pada tanggal acuan/kunjungan.
 * Batas:
 * - balita: kurang dari 5 tahun (< 5)
 * - anak: 5 sampai kurang dari 12 (5 <= usia < 12)
 * - remaja: 12 sampai kurang dari 18 (12 <= usia < 18)
 * - dewasa: 18 sampai kurang dari 60 (18 <= usia < 60)
 * - lansia: 60 tahun ke atas (>= 60)
 */
export function kategoriUmur(
  tanggalLahir: string | Date,
  tanggalAcuan?: string | Date,
): KategoriUmur {
  const usia = hitungUsia(tanggalLahir, tanggalAcuan);

  if (usia.tahun < 5) {
    return "balita";
  }
  if (usia.tahun < 12) {
    return "anak";
  }
  if (usia.tahun < 18) {
    return "remaja";
  }
  if (usia.tahun < 60) {
    return "dewasa";
  }
  return "lansia";
}
