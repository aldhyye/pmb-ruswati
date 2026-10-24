import { parsePureUtcDate, getTodayJakartaYmd } from "@/lib/pregnancy";

export const HARI_PERINGATAN_KEDALUWARSA = 30;

export type StatusStok = "habis" | "menipis" | "aman";
export type StatusKedaluwarsa = "kedaluwarsa" | "hampir" | "aman";

export interface BatchItem {
  id?: string;
  batchId?: string;
  jumlahSisa: number;
  kedaluwarsa?: string | Date | null;
}

export interface AlokasiFefoResult {
  batchId: string;
  ambil: number;
}

export class StokTidakCukupError extends Error {
  readonly tersedia: number;
  readonly diminta: number;

  constructor(tersedia: number, diminta: number) {
    super(`Stok tidak cukup. Tersedia: ${tersedia}, diminta: ${diminta}`);
    this.name = "StokTidakCukupError";
    this.tersedia = tersedia;
    this.diminta = diminta;
  }
}

/**
 * Menentukan status kecukupan stok berdasarkan stok tersedia dan batas minimum.
 * - "habis": tersedia <= 0
 * - "menipis": tersedia <= batasMinimum
 * - "aman": selain itu
 */
export function statusStok(tersedia: number, batasMinimum: number): StatusStok {
  if (tersedia <= 0) {
    return "habis";
  }
  if (tersedia <= batasMinimum) {
    return "menipis";
  }
  return "aman";
}

/**
 * Menentukan status kedaluwarsa suatu tanggal relatif terhadap hariIni (Asia/Jakarta).
 * - "aman": jika tanpa tanggal (null/undefined)
 * - "kedaluwarsa": jika tanggal sebelum hari ini
 * - "hampir": jika dalam rentang 30 hari ke depan (0 <= hari <= 30)
 * - "aman": selain itu
 */
export function statusKedaluwarsa(
  tanggal?: string | Date | null,
  hariIniInput?: string | Date,
): StatusKedaluwarsa {
  if (!tanggal) {
    return "aman";
  }

  const today = parsePureUtcDate(hariIniInput ?? getTodayJakartaYmd());
  const targetDate = parsePureUtcDate(tanggal);

  if (isNaN(targetDate.getTime())) {
    return "aman";
  }

  const MS_PER_DAY = 24 * 60 * 60 * 1000;
  const diffDays = Math.round((targetDate.getTime() - today.getTime()) / MS_PER_DAY);

  if (diffDays < 0) {
    return "kedaluwarsa";
  }
  if (diffDays <= HARI_PERINGATAN_KEDALUWARSA) {
    return "hampir";
  }
  return "aman";
}

/**
 * Menghitung total stok tersedia dari daftar batch (hanya batch belum kedaluwarsa dengan sisa > 0).
 */
export function hitungStokTersedia(
  batches: BatchItem[],
  hariIniInput?: string | Date,
): number {
  return batches.reduce((total, batch) => {
    if (batch.jumlahSisa <= 0) return total;
    if (statusKedaluwarsa(batch.kedaluwarsa, hariIniInput) === "kedaluwarsa") {
      return total;
    }
    return total + batch.jumlahSisa;
  }, 0);
}

/**
 * Menghitung total stok yang sudah kedaluwarsa dengan sisa > 0.
 */
export function hitungStokKedaluwarsa(
  batches: BatchItem[],
  hariIniInput?: string | Date,
): number {
  return batches.reduce((total, batch) => {
    if (batch.jumlahSisa <= 0) return total;
    if (statusKedaluwarsa(batch.kedaluwarsa, hariIniInput) === "kedaluwarsa") {
      return total + batch.jumlahSisa;
    }
    return total;
  }, 0);
}

/**
 * Mencari tanggal kedaluwarsa terdekat dari batch yang bersisa dan belum kedaluwarsa.
 */
export function kedaluwarsaTerdekat(
  batches: BatchItem[],
  hariIniInput?: string | Date,
): Date | null {
  const validBatches = batches.filter((b) => {
    if (b.jumlahSisa <= 0 || !b.kedaluwarsa) return false;
    return statusKedaluwarsa(b.kedaluwarsa, hariIniInput) !== "kedaluwarsa";
  });

  if (validBatches.length === 0) return null;

  validBatches.sort((a, b) => {
    const timeA = parsePureUtcDate(a.kedaluwarsa!).getTime();
    const timeB = parsePureUtcDate(b.kedaluwarsa!).getTime();
    return timeA - timeB;
  });

  return parsePureUtcDate(validBatches[0].kedaluwarsa!);
}

/**
 * Alokasi FEFO (First Expired, First Out):
 * 1. Urutkan menurut kedaluwarsa terdekat (tanpa tanggal paling akhir).
 * 2. Lewati batch yang sudah kedaluwarsa atau sisa <= 0.
 * 3. Jika total stok tersedia < jumlah, lempar StokTidakCukupError.
 * 4. Kembalikan [{ batchId, ambil }].
 */
export function alokasiFefo(
  batches: BatchItem[],
  jumlah: number,
  hariIniInput?: string | Date,
): AlokasiFefoResult[] {
  if (jumlah <= 0 || !Number.isInteger(jumlah)) {
    throw new Error("Jumlah harus berupa bilangan bulat positif lebih dari 0");
  }

  // Filter batch yang belum kedaluwarsa dan memiliki sisa stok
  const validBatches = batches
    .filter((b) => {
      if (b.jumlahSisa <= 0) return false;
      return statusKedaluwarsa(b.kedaluwarsa, hariIniInput) !== "kedaluwarsa";
    })
    .map((b) => ({ ...b }));

  const totalTersedia = validBatches.reduce((sum, b) => sum + b.jumlahSisa, 0);

  if (totalTersedia < jumlah) {
    throw new StokTidakCukupError(totalTersedia, jumlah);
  }

  // Urutkan FEFO: tanggal terdekat lebih dulu, tanpa tanggal paling akhir
  validBatches.sort((a, b) => {
    if (a.kedaluwarsa && b.kedaluwarsa) {
      return (
        parsePureUtcDate(a.kedaluwarsa).getTime() -
        parsePureUtcDate(b.kedaluwarsa).getTime()
      );
    }
    if (a.kedaluwarsa && !b.kedaluwarsa) return -1;
    if (!a.kedaluwarsa && b.kedaluwarsa) return 1;
    return 0;
  });

  let sisaKebutuhan = jumlah;
  const hasil: AlokasiFefoResult[] = [];

  for (const batch of validBatches) {
    if (sisaKebutuhan <= 0) break;
    const batchId = batch.batchId ?? batch.id;
    if (!batchId) {
      throw new Error("Batch tidak memiliki id");
    }

    const ambil = Math.min(batch.jumlahSisa, sisaKebutuhan);
    hasil.push({ batchId, ambil });
    sisaKebutuhan -= ambil;
  }

  return hasil;
}
