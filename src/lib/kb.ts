import { parsePureUtcDate, formatUtcToYmd } from "@/lib/pregnancy";

/**
 * Daftar metode Keluarga Berencana (KB) PMB Ruswati.
 * dikonfirmasi bidan
 */

export interface KbMetodeOption {
  value: string;
  label: string;
}

export const DAFTAR_METODE_KB: readonly KbMetodeOption[] = [
  { value: "Suntik 1 bulan", label: "Suntik 1 bulan" },
  { value: "Suntik 3 bulan", label: "Suntik 3 bulan" },
  { value: "Pil", label: "Pil" },
  { value: "Implan", label: "Implan" },
  { value: "IUD", label: "IUD" },
  { value: "Kondom", label: "Kondom" },
  { value: "Lainnya", label: "Lainnya" },
] as const;

export const STATUS_AKSEPTOR_OPTIONS = [
  { value: "BARU", label: "Baru" },
  { value: "ULANG", label: "Ulang" },
  { value: "GANTI_CARA", label: "Ganti cara" },
  { value: "CABUT", label: "Cabut" },
] as const;

export type StatusAkseptorCode = (typeof STATUS_AKSEPTOR_OPTIONS)[number]["value"];

/**
 * Hitung saran otomatis tanggal kembali untuk metode KB:
 * - Suntik 1 bulan: +28 hari
 * - Suntik 3 bulan: +84 hari
 * - Pil: +28 hari
 * - Metode lainnya: null (kosong)
 */
export function hitungSaranTanggalKembali(
  metode: string,
  tanggalKunjungan: string | Date,
  statusAkseptor?: StatusAkseptorCode | string,
): string | null {
  if (statusAkseptor === "CABUT") {
    return null;
  }

  const baseDate = parsePureUtcDate(tanggalKunjungan);
  if (isNaN(baseDate.getTime())) return null;

  let tambahHari: number | null = null;
  if (metode === "Suntik 1 bulan") {
    tambahHari = 28;
  } else if (metode === "Suntik 3 bulan") {
    tambahHari = 84;
  } else if (metode === "Pil") {
    tambahHari = 28;
  }

  if (tambahHari === null) {
    return null;
  }

  const resultDate = new Date(
    Date.UTC(
      baseDate.getUTCFullYear(),
      baseDate.getUTCMonth(),
      baseDate.getUTCDate() + tambahHari,
    ),
  );

  return formatUtcToYmd(resultDate);
}
