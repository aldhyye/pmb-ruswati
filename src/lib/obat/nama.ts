/**
 * Utilitas normalisasi dan perbandingan nama obat.
 * Sesuai aturan PMB Ruswati:
 * - Menghapus spasi di awal dan akhir (trim).
 * - Mengubah spasi berulang atau spasi ganda menjadi spasi tunggal.
 * - Perbandingan tidak membedakan huruf besar dan kecil (case-insensitive).
 */

export function normalisasiNamaObat(nama: string): string {
  if (!nama) return "";
  return nama.trim().replace(/\s+/g, " ");
}

export function adalahNamaObatSama(namaA: string, namaB: string): boolean {
  const normA = normalisasiNamaObat(namaA).toLowerCase();
  const normB = normalisasiNamaObat(namaB).toLowerCase();
  return normA === normB;
}
