/**
 * Fungsi manipulasi dan aritmetika tanggal murni untuk SIM PMB Ruswati.
 */

/**
 * Menambahkan n bulan kalender ke tanggal YYYY-MM-DD.
 * Bila hari pada tanggal asal melebihi jumlah hari di bulan tujuan,
 * gunakan hari terakhir di bulan tujuan.
 *
 * Contoh:
 * 2026-10-24 + 1 = 2026-11-24
 * 2026-01-31 + 1 = 2026-02-28
 * 2028-01-31 + 1 = 2028-02-29 (kabisat)
 * 2026-10-24 + 6 = 2027-04-24
 */
export function addMonths(ymd: string, months: number): string {
  const parts = ymd.split("-").map(Number);
  if (parts.length !== 3 || isNaN(parts[0]) || isNaN(parts[1]) || isNaN(parts[2])) {
    return ymd;
  }
  const [year, month, day] = parts;
  const targetMonthIndex = (month - 1) + months;
  const targetYear = year + Math.floor(targetMonthIndex / 12);
  const targetMonth = ((targetMonthIndex % 12) + 12) % 12 + 1;
  const daysInMonth = new Date(Date.UTC(targetYear, targetMonth, 0)).getUTCDate();
  const targetDay = Math.min(day, daysInMonth);
  return `${targetYear}-${String(targetMonth).padStart(2, "0")}-${String(targetDay).padStart(2, "0")}`;
}
