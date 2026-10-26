/**
 * Logika murni perhitungan kehamilan & obstetri PMB Ruswati.
 * Seluruh fungsi memakai tanggal murni (tanpa jam) dan aritmetika UTC agar tidak terpengaruh zona waktu.
 */

export interface UsiaKehamilan {
  minggu: number;
  hari: number;
}

/**
 * Parsing tanggal menjadi Date UTC murni (jam 00:00:00.000Z).
 * Mencegah pergeseran hari akibat timezone lokal.
 */
export function parsePureUtcDate(input: string | Date): Date {
  if (typeof input === "string") {
    const cleanStr = input.split("T")[0].trim();
    const parts = cleanStr.split("-").map(Number);
    if (parts.length === 3 && !isNaN(parts[0]) && !isNaN(parts[1]) && !isNaN(parts[2])) {
      return new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
    }
  }
  const d = new Date(input);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

/**
 * Format Date UTC ke string "YYYY-MM-DD".
 */
export function formatUtcToYmd(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Hitung Hari Perkiraan Lahir (HPL) dengan rumus Naegele:
 * - HPHT +7 hari (lakukan penjumlahan hari dulu dengan limpahan bulan).
 * - Bila bulan hasil penjumlahan <= Maret (Jan, Feb, Mar): bulan +9, tahun sama.
 * - Bila bulan hasil penjumlahan > Maret (Apr s/d Des): bulan -3, tahun +1.
 */
export function hitungHplNaegele(hphtInput: string | Date): Date {
  const hpht = parsePureUtcDate(hphtInput);

  // 1. Penjumlahan hari dulu dengan limpahan bulan (+7 hari)
  const afterDays = new Date(
    Date.UTC(hpht.getUTCFullYear(), hpht.getUTCMonth(), hpht.getUTCDate() + 7),
  );

  const dayAfter = afterDays.getUTCDate();
  const monthAfter = afterDays.getUTCMonth(); // 0 = Jan, 1 = Feb, 2 = Mar...
  const yearAfter = afterDays.getUTCFullYear();

  let hplMonth: number;
  let hplYear: number;

  if (monthAfter <= 2) {
    // Bulan Januari - Maret: bulan +9, tahun tetap
    hplMonth = monthAfter + 9;
    hplYear = yearAfter;
  } else {
    // Bulan April - Desember: bulan -3, tahun +1
    hplMonth = monthAfter - 3;
    hplYear = yearAfter + 1;
  }

  return new Date(Date.UTC(hplYear, hplMonth, dayAfter));
}

/**
 * Hitung usia kehamilan dari HPHT sampai tanggal kunjungan.
 * Mengembalikan { minggu, hari } dari selisih hari / 7.
 */
export function hitungUsiaKehamilan(
  hphtInput: string | Date,
  tanggalKunjunganInput: string | Date,
): UsiaKehamilan {
  const hpht = parsePureUtcDate(hphtInput);
  const kunjungan = parsePureUtcDate(tanggalKunjunganInput);

  const MS_PER_DAY = 24 * 60 * 60 * 1000;
  const selisihHari = Math.floor((kunjungan.getTime() - hpht.getTime()) / MS_PER_DAY);

  if (selisihHari < 0) {
    return { minggu: 0, hari: 0 };
  }

  const minggu = Math.floor(selisihHari / 7);
  const hari = selisihHari % 7;

  return { minggu, hari };
}

/**
 * Format teks usia kehamilan ramah pengguna, misal "8 minggu 0 hari".
 */
export function formatUsiaKehamilan(usia: UsiaKehamilan): string {
  return `${usia.minggu} minggu ${usia.hari} hari`;
}

/**
 * Dapatkan tanggal hari ini dalam format YYYY-MM-DD zona waktu Asia/Jakarta.
 */
export function getTodayJakartaYmd(): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(new Date());
}

/**
 * Format status kehamilan berjalan untuk jadwal kontrol portal pasien.
 * Format: "Hamil 28 minggu 2 hari · HPL 17 Mar 2027"
 */
export function formatStatusKehamilan(
  hphtInput: string | Date,
  refDateInput?: string | Date,
): string {
  const hpht = parsePureUtcDate(hphtInput);
  const ref = refDateInput
    ? parsePureUtcDate(refDateInput)
    : parsePureUtcDate(getTodayJakartaYmd());

  const usia = hitungUsiaKehamilan(hpht, ref);
  const hpl = hitungHplNaegele(hpht);

  const formatter = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
  const hplStr = formatter.format(hpl);

  return `Hamil ${usia.minggu} minggu ${usia.hari} hari · HPL ${hplStr}`;
}
