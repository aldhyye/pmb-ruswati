/**
 * Helper penentu apakah suatu rute adalah formulir atau wizard
 * yang mengharuskan navigasi bawah disembunyikan pada mobile.
 */
export function isFormOrWizardPath(pathname: string): boolean {
  return (
    pathname.includes("/kunjungan/") ||
    pathname === "/bidan/pasien/baru" ||
    pathname.endsWith("/ubah") ||
    pathname.includes("/riwayat-kehamilan")
  );
}

/** Apakah item navigasi sedang aktif untuk rute saat ini. */
export function itemNavAktif(
  pathname: string,
  item: { href: string; exact?: boolean },
): boolean {
  if (item.exact) return pathname === item.href;
  return pathname.startsWith(item.href);
}
