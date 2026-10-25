/**
 * Definisi jenis kunjungan yang mendukung peresepan dan pemakaian obat dari inventaris stok.
 * Saat ini hanya UMUM dan ANC yang diaktifkan; KB dan Imunisasi tidak diaktifkan.
 */
export const JENIS_KUNJUNGAN_DENGAN_OBAT = ["UMUM", "ANC"] as const;

export type JenisKunjunganDenganObat = (typeof JENIS_KUNJUNGAN_DENGAN_OBAT)[number];

export function isKunjunganDenganObat(jenis: string): jenis is JenisKunjunganDenganObat {
  return JENIS_KUNJUNGAN_DENGAN_OBAT.includes(jenis as JenisKunjunganDenganObat);
}
