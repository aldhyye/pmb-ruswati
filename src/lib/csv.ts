/**
 * Utilitas pembuatan berkas CSV dengan proteksi injeksi rumus dan dukungan UTF-8 BOM.
 */

/**
 * Escape sel CSV:
 * 1. Cegah injeksi formula (CSV formula injection):
 *    Bila teks sel diawali oleh '=', '+', '-', atau '@', beri awalan petik tunggal (').
 * 2. Escape karakter pembatas:
 *    Bila mengandung tanda kutip ganda ("), koma (,), atau baris baru (\n, \r),
 *    tanda kutip ganda digandakan (" -> "") dan seluruh sel dibungkus tanda kutip ganda.
 */
export function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) {
    return "";
  }

  let str = String(value);

  // Cegah injeksi formula Excel / Google Sheets
  if (/^[=+\-@]/.test(str)) {
    str = `'${str}`;
  }

  // Jika mengandung pemisah, tanda petik, atau baris baru, bungkus dengan kutip ganda
  if (/[",\r\n]/.test(str)) {
    str = `"${str.replace(/"/g, '""')}"`;
  }

  return str;
}

export interface KartuStokCsvRow {
  tanggalWib: string;
  jamWib: string;
  obat: string;
  kedaluwarsaBatch: string;
  tipe: string;
  alasan: string;
  jumlah: number;
  catatan: string;
}

export const KARTU_STOK_CSV_HEADERS = [
  "tanggal WIB",
  "jam WIB",
  "obat",
  "kedaluwarsa batch",
  "tipe",
  "alasan",
  "jumlah",
  "catatan",
];

/**
 * Format baris data kartu stok menjadi string CSV UTF-8 dengan BOM.
 */
export function generateKartuStokCsv(rows: KartuStokCsvRow[]): string {
  const headerLine = KARTU_STOK_CSV_HEADERS.map(escapeCsvCell).join(",");
  const dataLines = rows.map((row) =>
    [
      row.tanggalWib,
      row.jamWib,
      row.obat,
      row.kedaluwarsaBatch,
      row.tipe,
      row.alasan,
      row.jumlah,
      row.catatan,
    ]
      .map(escapeCsvCell)
      .join(","),
  );

  // UTF-8 BOM (\uFEFF) di awal string untuk kompatibilitas Microsoft Excel
  return `\uFEFF${[headerLine, ...dataLines].join("\r\n")}\r\n`;
}
