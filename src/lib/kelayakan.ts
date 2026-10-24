import { parsePureUtcDate, getTodayJakartaYmd } from "@/lib/pregnancy";
import { hitungUsia } from "@/lib/usia";

export const MIN_UMUR_ANC = 10;
export const MAX_BULAN_IMUNISASI = 18;
export const MIN_UMUR_KB = 15;

export interface PasienKelayakanInput {
  jenisKelamin: string;
  tanggalLahir: Date | string;
}

/**
 * Hitung umur dalam tahun bulat berdasarkan tanggal referensi hari ini zona Asia/Jakarta
 */
export function hitungUmurTahun(
  tanggalLahir: Date | string,
  hariIniJakarta?: string,
): number {
  const refYmd = hariIniJakarta || getTodayJakartaYmd();
  const [refY, refM, refD] = refYmd.split("-").map(Number);

  const birthDate = parsePureUtcDate(tanggalLahir);
  if (isNaN(birthDate.getTime())) return 0;

  const bY = birthDate.getUTCFullYear();
  const bM = birthDate.getUTCMonth() + 1;
  const bD = birthDate.getUTCDate();

  let age = refY - bY;
  if (refM < bM || (refM === bM && refD < bD)) {
    age -= 1;
  }
  return age;
}

/**
 * Fungsi murni untuk mengecek apakah pasien berhak/layak mendapatkan layanan ANC:
 * - jenisKelamin harus PEREMPUAN
 * - umur >= MIN_UMUR_ANC (bawaan 10 tahun) dihitung terhadap hari ini zona Asia/Jakarta
 */
export function bolehAnc(
  pasien: PasienKelayakanInput,
  hariIniJakarta?: string,
): boolean {
  if (pasien.jenisKelamin !== "PEREMPUAN") {
    return false;
  }
  const umur = hitungUmurTahun(pasien.tanggalLahir, hariIniJakarta);
  return umur >= MIN_UMUR_ANC;
}

/**
 * Fungsi murni untuk mengecek apakah pasien berhak/layak mendapatkan layanan Imunisasi:
 * - totalBulan <= MAX_BULAN_IMUNISASI (18 bulan, artinya sampai 18 bulan 29 hari)
 * - semua jenis kelamin
 */
export function bolehImunisasi(
  pasien: { tanggalLahir: Date | string },
  hariIniJakarta?: string,
): boolean {
  const usia = hitungUsia(pasien.tanggalLahir, hariIniJakarta);
  return usia.totalBulan <= MAX_BULAN_IMUNISASI;
}

/**
 * Fungsi murni untuk mengecek apakah pasien berhak/layak mendapatkan layanan KB:
 * - jenisKelamin harus PEREMPUAN
 * - umur >= MIN_UMUR_KB (bawaan 15 tahun)
 */
export function bolehKb(
  pasien: PasienKelayakanInput,
  hariIniJakarta?: string,
): boolean {
  if (pasien.jenisKelamin !== "PEREMPUAN") {
    return false;
  }
  const umur = hitungUmurTahun(pasien.tanggalLahir, hariIniJakarta);
  return umur >= MIN_UMUR_KB;
}
