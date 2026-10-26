/**
 * Utilitas navigasi portal pasien PMB Ruswati.
 */

export function isPasienFormPath(pathname: string): boolean {
  return (
    pathname.includes("/ubah") ||
    pathname.includes("/baru") ||
    pathname.includes("/cetak")
  );
}
