/**
 * Utilitas pemformatan data untuk PMB Ruswati.
 * Mengikuti pedoman bahasa Indonesia dan angka tabular.
 */

/**
 * Format nomor urut rekam medis menjadi format resmi PMB Ruswati: RM-000123
 */
export function formatRm(rmSeq: number): string {
  return `RM-${String(rmSeq).padStart(6, "0")}`;
}

/**
 * Parsing input pencarian apakah menyerupai nomor RM.
 * Menangani input seperti "RM-000123", "RM-123", "rm123", atau angka murni "123".
 * Mengembalikan angka seq jika valid, atau null jika bukan.
 */
export function parseRmQuery(query: string): number | null {
  const clean = query.trim().toUpperCase();
  const rmMatch = clean.match(/^(?:RM-?|RM\s*)?(\d+)$/);
  if (rmMatch && rmMatch[1]) {
    const num = parseInt(rmMatch[1], 10);
    return isNaN(num) ? null : num;
  }
  return null;
}

/**
 * Hitung dan format umur dari tanggal lahir.
 * - Bila >= 1 tahun: "X tahun"
 * - Bila < 1 tahun: "X bulan" atau "X hari"
 */
export function formatUmur(tanggalLahir: Date | string): string {
  const birth = typeof tanggalLahir === "string" ? new Date(tanggalLahir) : tanggalLahir;
  const now = new Date();

  let years = now.getFullYear() - birth.getFullYear();
  let months = now.getMonth() - birth.getMonth();
  const days = now.getDate() - birth.getDate();

  if (days < 0) {
    months -= 1;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  if (years >= 1) {
    return `${years} tahun`;
  }
  if (months >= 1) {
    return `${months} bulan`;
  }
  return "Kurang dari 1 bulan";
}

/**
 * Format tanggal format Indonesia panjang: "12 Januari 2024"
 */
export function formatTanggal(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(d);
}

/**
 * Format tanggal untuk value input HTML type="date": "YYYY-MM-DD"
 */
export function formatDateForInput(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
