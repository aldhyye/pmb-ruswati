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

/** Satu-satunya sumber daftar tujuan navigasi bidan (sidebar desktop dan panel menu HP). */
export const NAV_SEMUA: NavItem[] = [
  { label: "Beranda", href: "/bidan", icon: Home, exact: true },
  { label: "Jadwal", href: "/bidan/jadwal", icon: CalendarDays },
  { label: "Pasien", href: "/bidan/pasien", icon: Users },
  { label: "Kunjungan", href: "/bidan/kunjungan", icon: Calendar },
  { label: "Obat", href: "/bidan/obat", icon: Pill },
  { label: "Laporan", href: "/bidan/laporan", icon: FileText },
  { label: "Pengaturan", href: "/bidan/pengaturan", icon: Settings },
];
