/**
 * Logika murni penanganan navigasi kembali aman untuk PMB Ruswati.
 */

const CONTROL_CHAR_REGEX = /[\x00-\x1F\x7F]/;
const SCHEME_REGEX = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;

/**
 * Memvalidasi apakah path aman:
 * - Diawali "/bidan" dan BUKAN "//"
 * - Tanpa skema URL (http:, https:, javascript:, dsb)
 * - Tanpa backslash (\) dan traversal (..)
 * - Tanpa karakter kontrol
 * - Panjang <= 500 karakter
 */
function isSafePath(path: string): boolean {
  if (!path || typeof path !== "string") return false;
  const trimmed = path.trim();
  if (!trimmed || trimmed.length > 500) return false;
  if (CONTROL_CHAR_REGEX.test(trimmed)) return false;
  if (trimmed.includes("\\") || trimmed.includes("..")) return false;
  if (trimmed.startsWith("//") || !trimmed.startsWith("/bidan")) return false;
  if (SCHEME_REGEX.test(trimmed)) return false;
  return true;
}

/**
 * Memangkas parameter 'kembali' bersarang agar maksimal 2 tingkat navigasi.
 * Tingkat 1: path itu sendiri
 * Tingkat 2: kembali di dalam path
 * Tingkat 3+: dibuang
 */
export function pangkasKembaliBersarang(
  pathAndQuery: string,
  maxDepth: number = 2,
): string {
  if (!pathAndQuery || maxDepth <= 0) return "";
  try {
    const url = new URL(pathAndQuery, "https://pmb-ruswati.local");
    const kembali = url.searchParams.get("kembali");
    if (!kembali) {
      const search = url.searchParams.toString();
      return `${url.pathname}${search ? `?${search}` : ""}`;
    }

    // Jika kedalaman tersisa <= 1, maka kembali di dalam URL ini harus dibuang
    if (maxDepth <= 1) {
      url.searchParams.delete("kembali");
      const search = url.searchParams.toString();
      return `${url.pathname}${search ? `?${search}` : ""}`;
    }

    // Periksa apakah nilai kembali aman
    if (!isSafePath(kembali)) {
      url.searchParams.delete("kembali");
      const search = url.searchParams.toString();
      return `${url.pathname}${search ? `?${search}` : ""}`;
    }

    // Pangkas anak kembali dengan kedalaman sisa (maxDepth - 1)
    const childKembali = pangkasKembaliBersarang(kembali, maxDepth - 1);
    if (childKembali) {
      url.searchParams.set("kembali", childKembali);
    } else {
      url.searchParams.delete("kembali");
    }

    const search = url.searchParams.toString();
    return `${url.pathname}${search ? `?${search}` : ""}`;
  } catch {
    return pathAndQuery.split("?")[0];
  }
}

/**
 * Tambahkan parameter 'kembali' ke alamat tujuan dengan URL-encoded.
 * Parameter 'kembali' di dalam alamat asal dipangkas maksimal 2 tingkat.
 */
export function denganKembali(href: string, kembali: string): string {
  if (!kembali) return href;
  const cleanKembali = pangkasKembaliBersarang(kembali, 2);
  if (!cleanKembali) return href;
  const separator = href.includes("?") ? "&" : "?";
  const result = `${href}${separator}kembali=${encodeURIComponent(cleanKembali)}`;
  return result.length <= 500 ? result : href;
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
 * 7. Parameter kembali bersarang dibatasi maksimal 2 tingkat.
 */
export function bacaKembali(
  nilai: string | null | undefined,
  fallback: string,
): string {
  if (!nilai || typeof nilai !== "string") {
    return fallback;
  }

  const trimmed = nilai.trim();
  if (!isSafePath(trimmed)) {
    return fallback;
  }

  // Pangkas kembali bersarang maksimal 2 tingkat
  const bersih = pangkasKembaliBersarang(trimmed, 2);

  if (!isSafePath(bersih)) {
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
  if (basePath === "/bidan/jadwal" || basePath.startsWith("/bidan/jadwal/")) {
    return "Jadwal";
  }
  if (basePath === "/bidan/laporan" || basePath.startsWith("/bidan/laporan/")) {
    return "Laporan";
  }
  if (basePath === "/bidan/pengaturan") {
    return "Pengaturan";
  }
  if (basePath === "/bidan/akun-pasien") {
    return "Akun belum tertaut";
  }

  return "Kembali";
}
