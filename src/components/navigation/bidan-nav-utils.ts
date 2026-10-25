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
