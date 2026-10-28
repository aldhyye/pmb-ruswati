import {
  bacaUkuranTeks,
  buatTeksCookieUkuranTeks,
  type UkuranTeks,
} from "./ukuran-teks";

/** Nama peristiwa agar semua pemilih di halaman ikut sinkron. */
export const PERISTIWA_UKURAN_TEKS = "pmb:ukuran-teks";

/** Ukuran yang sedang berlaku di <html> (hanya klien). */
export function ukuranTeksSaatIni(): UkuranTeks {
  if (typeof document === "undefined") return "normal";
  return bacaUkuranTeks(document.documentElement.dataset.ukuranTeks);
}

/**
 * Menerapkan dan menyimpan pilihan. Setiap akses penyimpanan dibungkus
 * try/catch: bila cookie diblokir, tampilan tetap berubah untuk sesi ini.
 */
export function terapkanUkuranTeks(ukuran: UkuranTeks): void {
  if (typeof document === "undefined") return;
  const aman = bacaUkuranTeks(ukuran);
  try {
    document.documentElement.dataset.ukuranTeks = aman;
  } catch {
    // abaikan: elemen akar tidak dapat diubah
  }
  try {
    document.cookie = buatTeksCookieUkuranTeks(aman);
  } catch {
    // abaikan: cookie diblokir peramban
  }
  try {
    window.dispatchEvent(new Event(PERISTIWA_UKURAN_TEKS));
  } catch {
    // abaikan
  }
}
