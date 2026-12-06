/**
 * Pemetaan seragam galat autentikasi Supabase ke pesan Bahasa Indonesia yang aman.
 * Aturan keamanan:
 * - Jangan pernah menampilkan teks galat mentah (error.message) dari Supabase ke UI.
 * - Jangan membedakan antara "email tidak terdaftar" dan "kata sandi salah".
 * - Jangan mencatat (log) galat bersama alamat email pengguna.
 */

export const PESAN_GALAT_AUTH = {
  KREDENSIAL_SALAH: "Email atau kata sandi salah.",
  RATE_LIMIT: "Terlalu banyak percobaan. Coba lagi beberapa menit lagi.",
  CAPTCHA_GAGAL: "Verifikasi keamanan gagal. Muat ulang halaman lalu coba lagi.",
  EMAIL_BELUM_DIKONFIRMASI:
    "Email Anda belum dikonfirmasi. Periksa kotak masuk email Anda untuk menyelesaikan konfirmasi.",
  UMUM: "Terjadi kendala. Coba lagi sebentar.",
} as const;

export const PESAN_KONFIRMASI_DAFTAR =
  "Periksa email Anda untuk konfirmasi.";

export const PESAN_KONFIRMASI_GANTI_EMAIL =
  "Tautan konfirmasi telah dikirim ke alamat email baru Anda. Email akun baru akan aktif setelah Anda menekan tautan konfirmasi tersebut.";

export interface GalatAuthSerupa {
  code?: string;
  message?: string;
  status?: number;
}

/**
 * Mengecek apakah galat Supabase merupakan penolakan karena CAPTCHA gagal atau kedaluwarsa.
 */
export function adalahGalatCaptcha(error: GalatAuthSerupa | null | undefined): boolean {
  if (!error) return false;
  const code = (error.code || "").toLowerCase();
  const msg = (error.message || "").toLowerCase();
  return (
    code === "captcha_failed" ||
    code.includes("captcha") ||
    msg.includes("captcha") ||
    msg.includes("turnstile")
  );
}

/**
 * Mengecek apakah galat Supabase merupakan pembatasan frekuensi (rate limit / 429).
 */
export function adalahGalatRateLimit(error: GalatAuthSerupa | null | undefined): boolean {
  if (!error) return false;
  const code = (error.code || "").toLowerCase();
  const msg = (error.message || "").toLowerCase();
  return (
    error.status === 429 ||
    code === "over_request_rate_limit" ||
    code === "over_email_send_rate_limit" ||
    code === "over_sms_send_rate_limit" ||
    code.includes("rate_limit") ||
    msg.includes("rate limit") ||
    msg.includes("too many requests") ||
    msg.includes("once every")
  );
}

/**
 * Mengecek apakah galat pendaftaran disebabkan email sudah terdaftar.
 * Dipakai agar pendaftaran tidak membocorkan keberadaan akun.
 */
export function adalahGalatEmailSudahTerdaftar(
  error: GalatAuthSerupa | null | undefined,
): boolean {
  if (!error) return false;
  const code = (error.code || "").toLowerCase();
  const msg = (error.message || "").toLowerCase();
  return (
    code === "user_already_exists" ||
    code === "email_exists" ||
    msg.includes("already registered") ||
    msg.includes("already been registered") ||
    msg.includes("already been taken") ||
    msg.includes("email address not authorized") === false &&
      msg.includes("already exists") ||
    msg.includes("user already exists")
  );
}

/**
 * Mengecek apakah galat Supabase disebabkan kredensial masuk salah (email/sandi tidak cocok).
 * Galat CAPTCHA, rate limit, email belum dikonfirmasi, maupun gangguan jaringan mengembalikan false.
 */
export function adalahGalatKredensialSalah(
  error: GalatAuthSerupa | null | undefined,
): boolean {
  if (!error) return false;
  if (adalahGalatCaptcha(error) || adalahGalatRateLimit(error)) {
    return false;
  }
  const code = (error.code || "").toLowerCase();
  const msg = (error.message || "").toLowerCase();
  return (
    code === "invalid_credentials" ||
    code === "user_not_found" ||
    code === "invalid_grant" ||
    msg.includes("invalid login credentials") ||
    msg.includes("invalid credentials") ||
    msg.includes("user not found") ||
    msg.includes("invalid email or password")
  );
}

/**
 * Memetakan objek galat Supabase Auth menjadi satu pesan Bahasa Indonesia yang tetap.
 */
export function petaGalatAuthSupabase(
  error: GalatAuthSerupa | null | undefined,
): string {
  if (!error) {
    return PESAN_GALAT_AUTH.UMUM;
  }

  if (adalahGalatCaptcha(error)) {
    return PESAN_GALAT_AUTH.CAPTCHA_GAGAL;
  }

  if (adalahGalatRateLimit(error)) {
    return PESAN_GALAT_AUTH.RATE_LIMIT;
  }

  const code = (error.code || "").toLowerCase();
  const msg = (error.message || "").toLowerCase();

  if (
    code === "email_not_confirmed" ||
    msg.includes("email not confirmed")
  ) {
    return PESAN_GALAT_AUTH.EMAIL_BELUM_DIKONFIRMASI;
  }

  if (adalahGalatKredensialSalah(error)) {
    return PESAN_GALAT_AUTH.KREDENSIAL_SALAH;
  }

  return PESAN_GALAT_AUTH.UMUM;
}
