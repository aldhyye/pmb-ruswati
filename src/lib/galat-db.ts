export const PESAN_GALAT_KONEKSI_DB =
  "Database tidak dapat dijangkau. Periksa koneksi internet lalu coba lagi.";

const KODE_PRISMA_KONEKSI = new Set(["P1001", "P1002", "P1008", "P1017"]);
const KODE_JARINGAN = new Set(["ECONNREFUSED", "ETIMEDOUT", "ENOTFOUND"]);

/**
 * Mengenali galat koneksi basis data atau jaringan secara aman (dapat diimpor di server & klien):
 * - Prisma P1001 (Can't reach database server)
 * - Prisma P1002 (Database server reached but timed out)
 * - Prisma P1008 (Operations timed out)
 * - Prisma P1017 (Server has closed the connection)
 * - Kode jaringan: ECONNREFUSED, ETIMEDOUT, ENOTFOUND
 */
export function adalahGalatKoneksiDb(error: unknown): boolean {
  if (!error) return false;

  // Objek error dengan properti code atau errorCode (Prisma / pg driver / Node.js)
  if (typeof error === "object" && error !== null) {
    const errObj = error as Record<string, unknown>;

    // 1. Prisma Client code atau errorCode
    if (typeof errObj.code === "string") {
      const codeUpper = errObj.code.toUpperCase();
      if (KODE_PRISMA_KONEKSI.has(codeUpper) || KODE_JARINGAN.has(codeUpper)) {
        return true;
      }
    }

    if (typeof errObj.errorCode === "string") {
      const codeUpper = errObj.errorCode.toUpperCase();
      if (KODE_PRISMA_KONEKSI.has(codeUpper)) {
        return true;
      }
    }

    // 2. Periksa cause bersarang
    if (errObj.cause && adalahGalatKoneksiDb(errObj.cause)) {
      return true;
    }
  }

  // 3. Periksa teks message Error
  if (error instanceof Error) {
    const msg = error.message.toUpperCase();
    for (const code of KODE_JARINGAN) {
      if (msg.includes(code)) {
        return true;
      }
    }
    for (const code of KODE_PRISMA_KONEKSI) {
      if (msg.includes(code)) {
        return true;
      }
    }
  }

  return false;
}

/**
 * Mencatat hanya kode/nama galat ke konsol tanpa data pasien,
 * mematuhi aturan privasi rekam medis di AGENTS.md.
 */
export function catatGalatTanpaDataPasien(error: unknown): string {
  let kode = "UNKNOWN_ERROR";

  if (typeof error === "object" && error !== null) {
    const errObj = error as Record<string, unknown>;
    if (typeof errObj.code === "string") {
      kode = errObj.code;
    } else if (typeof errObj.errorCode === "string") {
      kode = `PRISMA_INIT_${errObj.errorCode}`;
    } else if (error instanceof Error) {
      kode = error.name || "Error";
    }
  }

  return kode;
}
