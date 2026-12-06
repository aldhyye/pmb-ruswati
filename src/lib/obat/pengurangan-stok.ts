/**
 * Logika murni perhitungan pengurangan stok obat yang diberikan di PMB Ruswati.
 */

export interface HitungPenguranganStokInput {
  isCustom: boolean;
  satuanStok?: string | null;
  stokTersedia?: number;
  jumlahInput: string;
  satuanInput: string;
  kurangiStokManual?: number | string | null;
}

export interface PenguranganStokResult {
  satuanSama: boolean;
  isBulatPositif: boolean;
  otomatis: boolean;
  butuhManual: boolean;
  jumlahKeluar: number | null;
  galat?: string;
  ringkasanEfek: string;
}

/**
 * Normalisasi string satuan: trim, lowercase, dan kompres spasi ganda.
 */
export function normalisasiSatuan(s?: string | null): string {
  if (!s) return "";
  return s.trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * Membandingkan apakah dua satuan setara setelah normalisasi (trim, lowercase, kompres spasi).
 */
export function apakahSatuanSama(
  a?: string | null,
  b?: string | null,
): boolean {
  const normA = normalisasiSatuan(a);
  const normB = normalisasiSatuan(b);
  return Boolean(normA && normA === normB);
}

/**
 * Normalisasi angka bulat positif dengan nol di depan (mis. "09" -> "9").
 * Nilai "0", "00", desimal, atau pecahan dipertahankan apa adanya.
 */
export function normalisasiJumlahInput(val: string): string {
  const trimmed = val.trim();
  if (/^0*[1-9]\d*$/.test(trimmed)) {
    return String(parseInt(trimmed, 10));
  }
  return trimmed;
}

/**
 * Validasi apakah teks berupa bilangan bulat positif >= 1 (menerima nol di depan seperti "09").
 */
export function isBilanganBulatPositif(val: string): boolean {
  return /^0*[1-9]\d*$/.test(val.trim());
}

/**
 * Validasi apakah teks berupa bilangan bulat non-negatif >= 0.
 */
export function isBilanganBulatNonNegatif(val: string): boolean {
  return /^(0|[1-9]\d*)$/.test(val.trim());
}

/**
 * Validasi format jumlah yang diterima: bilangan bulat positif, desimal (titik/koma), atau pecahan (misal 1/2).
 */
export function isValidJumlahFormat(val: string): boolean {
  const trimmed = val.trim();
  if (!trimmed) return false;

  // Format pecahan sederhana misal 1/2, 3/4
  if (/^\d+\/\d+$/.test(trimmed)) {
    const [pembilang, penyebut] = trimmed.split("/").map(Number);
    return pembilang > 0 && penyebut > 0;
  }

  // Format angka bulat atau desimal positif (mendukung titik atau koma)
  const normalized = trimmed.replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(normalized)) {
    return false;
  }

  const num = Number(normalized);
  return !isNaN(num) && isFinite(num) && num > 0;
}

function ekstrakNilaiJumlah(
  jumlahInput: string,
  satuanInput?: string | null,
): string {
  const trimmed = jumlahInput.trim();
  const unit = satuanInput?.trim();
  if (!trimmed || !unit) return trimmed;
  const escaped = unit.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const stripped = trimmed
    .replace(new RegExp(`\\s+${escaped}$`, "i"), "")
    .trim();
  return stripped || trimmed;
}

/**
 * Fungsi murni untuk menentukan pengurangan stok:
 * - Obat lain: tidak mengurangi stok (jumlahKeluar = null).
 * - Obat dari stok:
 *   * Satuan sama DAN jumlah bilangan bulat >= 1 -> otomatis (jumlahKeluar = jumlah).
 *   * Selain itu -> butuh isian manual (kurangiStokManual) yang wajib diisi bilangan bulat >= 0.
 */
export function hitungPenguranganStok(input: HitungPenguranganStokInput): PenguranganStokResult {
  if (input.isCustom) {
    return {
      satuanSama: false,
      isBulatPositif: false,
      otomatis: false,
      butuhManual: false,
      jumlahKeluar: null,
      ringkasanEfek: "Tidak mengurangi stok",
    };
  }

  const trimmedJumlah = ekstrakNilaiJumlah(input.jumlahInput, input.satuanInput);
  const satuanSama = apakahSatuanSama(input.satuanStok, input.satuanInput);
  const isBulat = isBilanganBulatPositif(trimmedJumlah);
  const satuanLabel = input.satuanStok?.trim() || "";

  // 0. Jumlah kosong atau tidak valid TIDAK boleh memunculkan kolom kurangi stok manual
  if (!trimmedJumlah) {
    return {
      satuanSama,
      isBulatPositif: false,
      otomatis: false,
      butuhManual: false,
      jumlahKeluar: null,
      galat: "Jumlah wajib diisi",
      ringkasanEfek: "Belum ditentukan",
    };
  }

  if (!isValidJumlahFormat(trimmedJumlah)) {
    return {
      satuanSama,
      isBulatPositif: false,
      otomatis: false,
      butuhManual: false,
      jumlahKeluar: null,
      galat: "Isi angka lebih dari 0.",
      ringkasanEfek: "Belum ditentukan",
    };
  }

  // 1. Kondisi Otomatis: Satuan sama persis dan jumlah bulat >= 1
  if (satuanSama && isBulat) {
    const n = parseInt(trimmedJumlah, 10);
    if (input.stokTersedia !== undefined && n > input.stokTersedia) {
      return {
        satuanSama: true,
        isBulatPositif: true,
        otomatis: true,
        butuhManual: false,
        jumlahKeluar: n,
        galat: `Stok tidak mencukupi (tersedia: ${input.stokTersedia} ${satuanLabel})`,
        ringkasanEfek: n > 0 ? `Stok -${n} ${satuanLabel}` : "Tidak mengurangi stok",
      };
    }

    return {
      satuanSama: true,
      isBulatPositif: true,
      otomatis: true,
      butuhManual: false,
      jumlahKeluar: n,
      ringkasanEfek: n > 0 ? `Stok -${n} ${satuanLabel}` : "Tidak mengurangi stok",
    };
  }

  // 2. Kondisi Manual: Satuan beda atau jumlah pecahan/desimal
  const manualRaw = input.kurangiStokManual;
  if (
    manualRaw === undefined ||
    manualRaw === null ||
    String(manualRaw).trim() === ""
  ) {
    return {
      satuanSama,
      isBulatPositif: isBulat,
      otomatis: false,
      butuhManual: true,
      jumlahKeluar: null,
      galat: `Kurangi stok (${satuanLabel}) wajib diisi (isi 0 jika tidak mengurangi stok)`,
      ringkasanEfek: "Belum ditentukan",
    };
  }

  const manualTrim = String(manualRaw).trim();
  if (!isBilanganBulatNonNegatif(manualTrim)) {
    return {
      satuanSama,
      isBulatPositif: isBulat,
      otomatis: false,
      butuhManual: true,
      jumlahKeluar: null,
      galat: "Kurangi stok harus berupa bilangan bulat 0 atau lebih",
      ringkasanEfek: "Belum ditentukan",
    };
  }

  const m = parseInt(manualTrim, 10);
  if (input.stokTersedia !== undefined && m > input.stokTersedia) {
    return {
      satuanSama,
      isBulatPositif: isBulat,
      otomatis: false,
      butuhManual: true,
      jumlahKeluar: m,
      galat: `Pengurangan stok (${m}) melebihi stok tersedia (${input.stokTersedia} ${satuanLabel})`,
      ringkasanEfek: m > 0 ? `Stok -${m} ${satuanLabel}` : "Tidak mengurangi stok",
    };
  }

  return {
    satuanSama,
    isBulatPositif: isBulat,
    otomatis: false,
    butuhManual: true,
    jumlahKeluar: m,
    ringkasanEfek: m > 0 ? `Stok -${m} ${satuanLabel}` : "Tidak mengurangi stok",
  };
}
