import {
  Home,
  Users,
  Calendar,
  CalendarDays,
  Pill,
  FileText,
  Settings,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  exact?: boolean;
}

/** Empat tujuan paling sering dipakai: tampil langsung di bar bawah HP. */
export const NAV_UTAMA: NavItem[] = [
  { label: "Beranda", href: "/bidan", icon: Home, exact: true },
  { label: "Jadwal", href: "/bidan/jadwal", icon: CalendarDays },
  { label: "Pasien", href: "/bidan/pasien", icon: Users },
  { label: "Kunjungan", href: "/bidan/kunjungan", icon: Calendar },
];

/** Tujuan lain: di bar bawah HP berada di menu "Lainnya" (7 item tidak muat di 360px). */
export const NAV_LAINNYA: NavItem[] = [
  { label: "Obat", href: "/bidan/obat", icon: Pill },
  { label: "Laporan", href: "/bidan/laporan", icon: FileText },
  { label: "Pengaturan", href: "/bidan/pengaturan", icon: Settings },
];

/** Sidebar desktop memuat semuanya. */
export const NAV_SEMUA: NavItem[] = [...NAV_UTAMA, ...NAV_LAINNYA];
