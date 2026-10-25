export interface ObatPencarianItem {
  id: string;
  nama: string;
  [key: string]: unknown;
}

/**
 * Normalisasi teks untuk pencarian:
 * Mengubah ke huruf kecil dan menghapus spasi serta tanda hubung.
 */
export function normalisasiTeksObat(teks: string): string {
  return teks.toLowerCase().replace(/[\s-]/g, "");
}

/**
 * Fungsi murni untuk mencari obat dari daftar obat aktif:
 * - Tidak membedakan huruf besar dan kecil.
 * - Mengabaikan spasi dan tanda hubung.
 * - Urutan prioritas:
 *   1. Yang namanya DIAWALI kata kunci (awalan).
 *   2. Yang MENGANDUNG kata kunci (substring).
 *   3. Pada tingkat kecocokan yang sama, diurutkan menurut abjad nama.
 * - Maksimal 8 item dikembalikan untuk panel hasil pencarian saat mencari dengan kata.
 * - Jika kata kosong, mengembalikan daftar urut abjad nama (maksimal 50 item).
 * - Jika tidak ada hasil yang cocok, mengembalikan array kosong [].
 */
export function cariObat<T extends { nama: string }>(
  daftar: T[],
  kata: string,
  options?: { limit?: number; maxEmptyLimit?: number },
): T[] {
  const limit = options?.limit ?? 8;
  const maxEmptyLimit = options?.maxEmptyLimit ?? 50;

  const trimmed = kata.trim();
  const queryNorm = normalisasiTeksObat(trimmed);

  if (!queryNorm) {
    // Tanpa kata kunci: semua obat urut abjad
    return [...daftar]
      .sort((a, b) => a.nama.localeCompare(b.nama, "id"))
      .slice(0, maxEmptyLimit);
  }

  interface ScoredItem<U> {
    item: U;
    isPrefix: boolean;
  }

  const matches: ScoredItem<T>[] = [];

  for (const item of daftar) {
    const nameNorm = normalisasiTeksObat(item.nama);
    const index = nameNorm.indexOf(queryNorm);

    if (index !== -1) {
      matches.push({
        item,
        isPrefix: index === 0,
      });
    }
  }

  if (matches.length === 0) {
    return [];
  }

  matches.sort((a, b) => {
    // 1. Yang namanya diawali kata terlebih dahulu
    if (a.isPrefix && !b.isPrefix) return -1;
    if (!a.isPrefix && b.isPrefix) return 1;

    // 2. Pada tingkat kecocokan yang sama, urut abjad nama
    return a.item.nama.localeCompare(b.item.nama, "id");
  });

  return matches.slice(0, limit).map((m) => m.item);
}

export interface HighlightPart {
  text: string;
  match: boolean;
}

/**
 * Memecah nama obat menjadi segmen-segmen untuk penebalan (highlight):
 * Bagian yang cocok dengan kata pencarian ditandai match: true (untuk ditebalkan).
 */
export function splitHighlightObat(
  nama: string,
  kata: string,
): HighlightPart[] {
  const trimmed = kata.trim();
  if (!trimmed) {
    return [{ text: nama, match: false }];
  }

  const queryNorm = normalisasiTeksObat(trimmed);
  if (!queryNorm) {
    return [{ text: nama, match: false }];
  }

  // Petakan setiap karakter nama asli ke karakter yang dinormalisasi
  const mapping: { origChar: string; normChar: string; origIndex: number }[] = [];
  for (let i = 0; i < nama.length; i++) {
    const c = nama[i];
    if (!/[\s-]/.test(c)) {
      mapping.push({ origChar: c, normChar: c.toLowerCase(), origIndex: i });
    }
  }

  const fullNormString = mapping.map((m) => m.normChar).join("");
  const normIndex = fullNormString.indexOf(queryNorm);

  if (normIndex === -1 || mapping.length === 0) {
    return [{ text: nama, match: false }];
  }

  const startOrigIndex = mapping[normIndex].origIndex;
  const endNormIndex = normIndex + queryNorm.length - 1;
  const endOrigIndex = mapping[endNormIndex].origIndex + 1;

  const parts: HighlightPart[] = [];

  if (startOrigIndex > 0) {
    parts.push({
      text: nama.slice(0, startOrigIndex),
      match: false,
    });
  }

  parts.push({
    text: nama.slice(startOrigIndex, endOrigIndex),
    match: true,
  });

  if (endOrigIndex < nama.length) {
    parts.push({
      text: nama.slice(endOrigIndex),
      match: false,
    });
  }

  return parts;
}
