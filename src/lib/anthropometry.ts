/**
 * Perhitungan antropometri klinis PMB Ruswati:
 * - Indeks Massa Tubuh (IMT): BB (kg) / (TB (m))^2
 * - Klasifikasi status gizi IMT
 * - Penilaian Risiko Kurang Energi Kronis (KEK) berdasarkan LILA
 */

export type KategoriImt = "Kurus" | "Normal" | "Gemuk" | "Obesitas";

type NumericLike = number | string | null | undefined | { toString(): string };

/**
 * Hitung IMT = BB (kg) / (TB meter)^2, bulatkan 1 desimal.
 * Mengembalikan null jika input kosong, bukan angka, atau tidak valid (<= 0).
 */
export function hitungImt(
  bbKg: NumericLike,
  tbCm: NumericLike,
): number | null {
  if (bbKg === null || bbKg === undefined || tbCm === null || tbCm === undefined) {
    return null;
  }


  const bbStr = String(bbKg).trim();
  const tbStr = String(tbCm).trim();

  if (bbStr === "" || tbStr === "") {
    return null;
  }

  const bb = Number(bbStr);
  const tb = Number(tbStr);

  if (isNaN(bb) || isNaN(tb) || bb <= 0 || tb <= 0) {
    return null;
  }

  const tbMeter = tb / 100;
  const imt = bb / (tbMeter * tbMeter);

  if (isNaN(imt) || !isFinite(imt)) {
    return null;
  }

  // Bulatkan ke 1 tempat desimal
  return Math.round(imt * 10) / 10;
}

/**
 * Kategori IMT sesuai standar PMB Ruswati:
 * - Kurus: < 18,5
 * - Normal: 18,5 sampai 25,0 (18,5 dan 25,0 tepat = Normal)
 * - Gemuk: > 25,0 sampai 27,0 (27,0 tepat = Gemuk)
 * - Obesitas: > 27,0
 */
export function kategoriImt(imt: number): KategoriImt {
  if (imt < 18.5) {
    return "Kurus";
  }
  if (imt <= 25.0) {
    return "Normal";
  }
  if (imt <= 27.0) {
    return "Gemuk";
  }
  return "Obesitas";
}

/**
 * Cek apakah pasien berisiko Kurang Energi Kronis (KEK) berdasarkan LILA.
 * LILA < 23,5 cm memicu risiko KEK; tepat 23,5 cm tidak memicu.
 */
export function isRisikoKek(lilaCm: NumericLike): boolean {
  if (lilaCm === null || lilaCm === undefined) return false;
  const valStr = String(lilaCm).trim();
  if (valStr === "") return false;
  const num = Number(valStr);
  if (isNaN(num) || num <= 0) return false;
  return num < 23.5;
}
