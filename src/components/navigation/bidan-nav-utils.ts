/** Apakah item navigasi sedang aktif untuk rute saat ini. */
export function itemNavAktif(
  pathname: string,
  item: { href: string; exact?: boolean },
): boolean {
  if (item.exact) return pathname === item.href;
  return pathname.startsWith(item.href);
}
