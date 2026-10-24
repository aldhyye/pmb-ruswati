/**
 * Logika murni penentuan sapaan, tanggal, dan rentang waktu WIB Asia/Jakarta.
 */

/**
 * Menentukan sapaan berdasarkan jam di WIB (Asia/Jakarta).
 * - Pagi: 05:00 - 10:59
 * - Siang: 11:00 - 14:59
 * - Sore: 15:00 - 17:59
 * - Malam: 18:00 - 04:59
 */
export function dapatkanSapaanWib(date: Date = new Date()): string {
  // Ambil jam dalam zona Asia/Jakarta
  const hourStr = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    hour12: false,
    timeZone: "Asia/Jakarta",
  }).format(date);

  const hour = parseInt(hourStr, 10);

  if (hour >= 5 && hour < 11) {
    return "Selamat pagi";
  }
  if (hour >= 11 && hour < 15) {
    return "Selamat siang";
  }
  if (hour >= 15 && hour < 18) {
    return "Selamat sore";
  }
  return "Selamat malam";
}

/**
 * Format tanggal lengkap bahasa Indonesia dalam zona Asia/Jakarta.
 * Contoh: "Sabtu, 24 Oktober 2026"
 */
export function formatTanggalLengkapWib(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

/**
 * Dapatkan daftar 7 hari terakhir (YYYY-MM-DD dan label hari pendek) berurutan dari 6 hari lalu sampai hari ini.
 */
export function dapatkanTujuhHariTerakhirWib(
  todayYmd?: string,
): Array<{ ymd: string; labelHari: string; tanggalHari: string; isHariIni: boolean }> {
  // Jika todayYmd tidak diberikan, hitung dari Asia/Jakarta
  const refYmd =
    todayYmd ||
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Jakarta",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());

  const [y, m, d] = refYmd.split("-").map(Number);
  const result = [];

  for (let i = 6; i >= 0; i--) {
    const curDate = new Date(Date.UTC(y, m - 1, d - i));
    const curYmd = curDate.toISOString().split("T")[0];

    const labelHari = new Intl.DateTimeFormat("id-ID", {
      weekday: "short",
      timeZone: "UTC",
    }).format(curDate);

    const tanggalHari = new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    }).format(curDate);

    result.push({
      ymd: curYmd,
      labelHari,
      tanggalHari,
      isHariIni: i === 0,
    });
  }

  return result;
}
