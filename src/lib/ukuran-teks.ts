/**
 * Preferensi "Ukuran teks" per perangkat (Normal / Besar).
 *
 * Disimpan di cookie (bukan data pasien) supaya server dapat memasang
 * atribut data-ukuran-teks pada <html> sebelum halaman digambar, sehingga
 * tidak ada kedip ukuran saat muat. Skala diterapkan lewat CSS (rem) di globals.css.
 * Modul ini murni (tanpa akses DOM) agar mudah diuji.
 */

export type UkuranTeks = "normal" | "besar";

export const KUNCI_UKURAN_TEKS = "pmb_ukuran_teks";
export const UKURAN_TEKS_BAWAAN: UkuranTeks = "normal";
export const MASA_BERLAKU_DETIK = 60 * 60 * 24 * 365;

export const OPSI_UKURAN_TEKS: ReadonlyArray<{ nilai: UkuranTeks; label: string }> = [
  { nilai: "normal", label: "Normal" },
  { nilai: "besar", label: "Besar" },
];

/** Nilai selain "besar" (kosong, rusak, salah ketik) selalu jatuh ke Normal. */
export function bacaUkuranTeks(mentah: unknown): UkuranTeks {
  return mentah === "besar" ? "besar" : UKURAN_TEKS_BAWAAN;
}

/** Membaca nilai dari string header Cookie / document.cookie. */
export function bacaUkuranTeksDariCookie(
  teksCookie: string | null | undefined,
): UkuranTeks {
  if (!teksCookie) return UKURAN_TEKS_BAWAAN;
  for (const potongan of teksCookie.split(";")) {
    const [kunci, ...sisa] = potongan.trim().split("=");
    if (kunci === KUNCI_UKURAN_TEKS) {
      return bacaUkuranTeks(sisa.join("="));
    }
  }
  return UKURAN_TEKS_BAWAAN;
}

/** Teks yang ditulis ke document.cookie untuk menyimpan pilihan. */
export function buatTeksCookieUkuranTeks(ukuran: UkuranTeks): string {
  return `${KUNCI_UKURAN_TEKS}=${bacaUkuranTeks(ukuran)}; path=/; max-age=${MASA_BERLAKU_DETIK}; SameSite=Lax`;
}
