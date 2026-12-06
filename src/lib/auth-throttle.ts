import { createHash } from "node:crypto";

/** Batas percobaan gagal masuk per akun dalam 1 jendela waktu. */
export const MAKS_GAGAL_AKUN = 5;

/** Batas percobaan gagal masuk per alamat IP dalam 1 jendela waktu. */
export const MAKS_GAGAL_IP = 20;

/** Durasi jendela pencatatan percobaan gagal (15 menit). */
export const DURASI_JENDELA_MS = 15 * 60 * 1000;

/** Durasi penguncian setelah batas percobaan gagal tercapai (15 menit). */
export const DURASI_KUNCI_MS = 15 * 60 * 1000;

export interface ThrottleRecord {
  kunci: string;
  gagal: number;
  jendelaMulai: Date;
  terkunciHingga: Date | null;
}

export interface StatusKegagalanBerikutnya {
  gagal: number;
  jendelaMulai: Date;
  terkunciHingga: Date | null;
}

/**
 * Menghasilkan hash SHA-256 hex untuk email yang sudah dinormalisasi lowercase.
 * Email asli tidak pernah disimpan ke tabel login_throttle.
 */
export function buatKunciAkun(email: string): string {
  const normal = email.trim().toLowerCase();
  return createHash("sha256").update(normal).digest("hex");
}

/**
 * Menghasilkan hash SHA-256 hex dengan prefiks "ip:" untuk alamat IP klien.
 * IP asli tidak pernah disimpan ke tabel login_throttle.
 */
export function buatKunciIp(ip: string): string {
  const normal = ip.trim();
  const hash = createHash("sha256").update(normal).digest("hex");
  return `ip:${hash}`;
}

/**
 * Mengekstrak alamat IP klien (elemen pertama) dari header x-forwarded-for.
 */
export function ekstrakIpKlien(
  xForwardedFor: string | null | undefined,
): string | null {
  if (!xForwardedFor || typeof xForwardedFor !== "string") {
    return null;
  }
  const pertama = xForwardedFor.split(",")[0]?.trim() || "";
  return pertama.length > 0 ? pertama : null;
}

/**
 * Mengecek secara murni apakah catatan throttle masih berada dalam masa kunci.
 */
export function apakahTerkunci(
  record: Pick<ThrottleRecord, "terkunciHingga"> | null | undefined,
  sekarang: Date = new Date(),
): boolean {
  if (!record?.terkunciHingga) {
    return false;
  }
  return record.terkunciHingga.getTime() > sekarang.getTime();
}

/**
 * Fungsi murni untuk menghitung state throttle berikutnya setelah satu kegagalan kredensial.
 * - Bila belum ada catatan, jendela 15 menit sudah lewat, atau kunci lama sudah berakhir: mulai jendela baru dengan gagal = 1.
 * - Bila masih terkunci: pertahankan status kunci yang berlaku.
 * - Bila gagal mencapai batasGagal: aktifkan kunci selama DURASI_KUNCI_MS (15 menit).
 */
export function hitungStatusKegagalan(
  sebelum: ThrottleRecord | null | undefined,
  batasGagal: number,
  sekarang: Date = new Date(),
): StatusKegagalanBerikutnya {
  const nowMs = sekarang.getTime();

  if (!sebelum) {
    return {
      gagal: 1,
      jendelaMulai: sekarang,
      terkunciHingga: 1 >= batasGagal ? new Date(nowMs + DURASI_KUNCI_MS) : null,
    };
  }

  // Jika sedang dalam masa kunci aktif, pertahankan kunci yang ada
  if (apakahTerkunci(sebelum, sekarang)) {
    return {
      gagal: sebelum.gagal,
      jendelaMulai: sebelum.jendelaMulai,
      terkunciHingga: sebelum.terkunciHingga,
    };
  }

  const jendelaLewat = nowMs - sebelum.jendelaMulai.getTime() >= DURASI_JENDELA_MS;
  const kunciLamaBerakhir = Boolean(
    sebelum.terkunciHingga && sebelum.terkunciHingga.getTime() <= nowMs,
  );

  if (jendelaLewat || kunciLamaBerakhir) {
    return {
      gagal: 1,
      jendelaMulai: sekarang,
      terkunciHingga: 1 >= batasGagal ? new Date(nowMs + DURASI_KUNCI_MS) : null,
    };
  }

  const gagalBaru = sebelum.gagal + 1;
  const terkunciHingga =
    gagalBaru >= batasGagal ? new Date(nowMs + DURASI_KUNCI_MS) : null;

  return {
    gagal: gagalBaru,
    jendelaMulai: sebelum.jendelaMulai,
    terkunciHingga,
  };
}
