import type { AlasanStok } from "@/generated/prisma/client";

/**
 * Format alasan mutasi stok menjadi teks ramah pengguna.
 */
export function formatAlasanStok(alasan: AlasanStok | string): string {
  switch (alasan) {
    case "STOK_AWAL":
      return "Stok Awal";
    case "PEMBELIAN":
      return "Pembelian";
    case "PEMAKAIAN_PASIEN":
      return "Resep Pasien";
    case "KOREKSI":
      return "Koreksi Stok";
    case "RUSAK_KEDALUWARSA":
      return "Rusak / Kedaluwarsa";
    default:
      return alasan;
  }
}
