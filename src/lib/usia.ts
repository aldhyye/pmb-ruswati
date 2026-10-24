import { parsePureUtcDate, getTodayJakartaYmd } from "@/lib/pregnancy";

export interface UsiaResult {
  tahun: number;
  bulan: number;
  hari: number;
  totalBulan: number;
}

/**
 * Tambah m bulan kalender ke tanggal basis.
 * Bila hari tidak ada di bulan tujuan (misal 31 Januari + 1 bulan = 29/28 Februari),
 * gunakan hari terakhir di bulan tersebut.
 */
export function tambahBulanKalender(baseDate: Date, monthsToAdd: number): Date {
  const baseYear = baseDate.getUTCFullYear();
  const baseMonth = baseDate.getUTCMonth();
  const baseDay = baseDate.getUTCDate();

  const targetYear = baseYear + Math.floor((baseMonth + monthsToAdd) / 12);
  const targetMonth = ((baseMonth + monthsToAdd) % 12 + 12) % 12;
  const maxDaysInTargetMonth = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  const targetDay = Math.min(baseDay, maxDaysInTargetMonth);

  return new Date(Date.UTC(targetYear, targetMonth, targetDay));
}

/**
 * Hitung usia dari tanggal lahir ke tanggal acuan (bawaan: hari ini zona Asia/Jakarta).
 * Mengembalikan { tahun, bulan, hari, totalBulan }.
 */
export function hitungUsia(
  tanggalLahir: string | Date,
  tanggalAcuan?: string | Date,
): UsiaResult {
  const birthDate = parsePureUtcDate(tanggalLahir);
  const refDate = tanggalAcuan
    ? parsePureUtcDate(tanggalAcuan)
    : parsePureUtcDate(getTodayJakartaYmd());

  if (isNaN(birthDate.getTime()) || isNaN(refDate.getTime()) || refDate < birthDate) {
    return { tahun: 0, bulan: 0, hari: 0, totalBulan: 0 };
  }

  // Perkiraan awal selisih bulan
  let m =
    (refDate.getUTCFullYear() - birthDate.getUTCFullYear()) * 12 +
    (refDate.getUTCMonth() - birthDate.getUTCMonth());

  if (tambahBulanKalender(birthDate, m) > refDate) {
    m -= 1;
  } else {
    while (tambahBulanKalender(birthDate, m + 1) <= refDate) {
      m += 1;
    }
  }

  const anchorDate = tambahBulanKalender(birthDate, m);
  const MS_PER_DAY = 24 * 60 * 60 * 1000;
  const hari = Math.round((refDate.getTime() - anchorDate.getTime()) / MS_PER_DAY);

  const totalBulan = m;
  const tahun = Math.floor(m / 12);
  const bulan = m % 12;

  return {
    tahun,
    bulan,
    hari,
    totalBulan,
  };
}

/**
 * Format representasi usia ramah pengguna:
 * - Di bawah 24 bulan: "X bulan Y hari" (misal: "2 bulan 3 hari", "0 bulan 5 hari")
 * - 24 bulan ke atas: "X tahun Y bulan" (misal: "2 tahun 0 bulan")
 */
export function formatUsia(usia: UsiaResult): string {
  if (usia.totalBulan < 24) {
    return `${usia.totalBulan} bulan ${usia.hari} hari`;
  }
  return `${usia.tahun} tahun ${usia.bulan} bulan`;
}
