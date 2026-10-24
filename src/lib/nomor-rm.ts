/**
 * Utilitas pemformatan dan penguraian Nomor Rekam Medis (RM) PMB Ruswati.
 *
 * Format resmi: enam digit berpasangan "XX-XX-XX".
 * Contoh:
 * - rmSeq: 1      -> "00-00-01"
 * - rmSeq: 1234   -> "00-12-34"
 * - rmSeq: 123456 -> "12-34-56"
 */

/**
 * Format nomor urut rekam medis (rmSeq) menjadi enam digit berpasangan "00-00-01".
 */
export function formatNomorRm(rmSeq: number): string {
  const safeNum = Math.max(0, Math.floor(rmSeq || 0));
  const padded = String(safeNum).padStart(6, "0");
  return `${padded.slice(0, 2)}-${padded.slice(2, 4)}-${padded.slice(4, 6)}`;
}

/**
 * Penguraian pencarian nomor RM.
 * Menerima dengan atau tanpa tanda hubung dan nol di depan ("1234", "001234", "00-12-34").
 * Juga menerima format dengan awalan "RM" atau "RM-".
 * Mengembalikan nomor urut integer (rmSeq) atau null bila bukan format nomor RM.
 */
export function parseSearchRm(query: string): number | null {
  if (!query) return null;
  const trimmed = query.trim();
  if (!trimmed) return null;

  // Hapus awalan opsional "RM" atau "RM-", semua tanda hubung, dan spasi
  const cleaned = trimmed.replace(/^RM\s*-?/i, "").replace(/-/g, "").trim();

  // Pastikan string hanya terdiri dari digit angka (minimal 1 digit)
  if (/^\d+$/.test(cleaned)) {
    const num = parseInt(cleaned, 10);
    return isNaN(num) || num <= 0 ? null : num;
  }

  return null;
}
