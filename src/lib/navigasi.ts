/**
 * Logika murni penanganan navigasi kembali aman untuk PMB Ruswati.
 */

const CONTROL_CHAR_REGEX = /[\x00-\x1F\x7F]/;
const SCHEME_REGEX = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;

/**
 * Membersihkan parameter 'kembali' bersarang dari URL string.
 */
function bersihkanKembaliBersarang(pathAndQuery: string): string {
  try {
    const url = new URL(pathAndQuery, "https://pmb-ruswati.local");
    url.searchParams.delete("kembali");
    const search = url.searchParams.toString();
    return `${url.pathname}${search ? `?${search}` : ""}`;
  } catch {
    return pathAndQuery.split("?")[0];
  }
}

/**
 * Tambahkan parameter 'kembali' ke alamat tujuan dengan URL-encoded.
 * Parameter 'kembali' bersarang di dalam alamat asal akan dibersihkan terlebih dahulu.
 */
export function denganKembali(href: string, kembali: string): string {
  if (!kembali) return href;
  const cleanKembali = bersihkanKembaliBersarang(kembali);
  const separator = href.includes("?") ? "&" : "?";
  return `${href}${separator}kembali=${encodeURIComponent(cleanKembali)}`;
}

/**
 * Validasi dan baca parameter kembali.
 * Bila tidak aman, mengembalikan nilai fallback.
 *
 * Aturan aman:
 * 1. Tidak kosong dan berupa string.
 * 2. Panjang <= 500 karakter.
 * 3. Tanpa karakter kontrol.
 * 4. Tanpa backslash (\) dan tanpa "..".
 * 5. Diawali "/bidan" dan BUKAN "//".
 * 6. Tanpa skema URL (http:, https:, javascript:, data:, dll).
 * 7. Parameter kembali bersarang dibuang.
 */
export function bacaKembali(
  nilai: string | null | undefined,
  fallback: string,
): string {
  if (!nilai || typeof nilai !== "string") {
    return fallback;
  }

  const trimmed = nilai.trim();
  if (!trimmed) {
    return fallback;
  }

  if (trimmed.length > 500) {
    return fallback;
  }

  if (CONTROL_CHAR_REGEX.test(trimmed)) {
    return fallback;
  }

  if (trimmed.includes("\\") || trimmed.includes("..")) {
    return fallback;
  }

  // Harus diawali "/bidan" dan BUKAN "//"
  if (trimmed.startsWith("//") || !trimmed.startsWith("/bidan")) {
    return fallback;
  }

  // Tanpa skema
  if (SCHEME_REGEX.test(trimmed)) {
    return fallback;
  }

  // Bersihkan parameter 'kembali' bersarang
  const bersih = bersihkanKembaliBersarang(trimmed);

  // Pastikan hasil bersih tetap aman diawali /bidan
  if (!bersih.startsWith("/bidan") || bersih.startsWith("//")) {
    return fallback;
  }

  return bersih;
}

/**
 * Dapatkan label teks tujuan kembali yang ramah pengguna.
 */
export function labelKembali(path: string): string {
  if (!path) return "Kembali";
  const basePath = path.split("?")[0].replace(/\/+$/, "") || "/";

  if (basePath === "/bidan") {
    return "Beranda";
  }
  if (basePath === "/bidan/kunjungan") {
    return "Register kunjungan";
  }
  if (basePath === "/bidan/pasien") {
    return "Daftar pasien";
  }
  if (/^\/bidan\/pasien\/[^/]+$/.test(basePath)) {
    return "Riwayat pasien";
  }
  if (basePath === "/bidan/obat" || basePath.startsWith("/bidan/obat/")) {
    return "Obat";
  }

  return "Kembali";
}
