"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  CalendarDays,
  ClipboardList,
  User,
  type LucideIcon,
} from "lucide-react";
import { isPasienFormPath } from "./pasien-nav-utils";
import { PemilihPasienAktif, type PasienRingkas } from "./PemilihPasienAktif";

export interface PasienNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  exact?: boolean;
}

const semuaNavItems: PasienNavItem[] = [
  { label: "Beranda", href: "/pasien", icon: Home, exact: true },
  { label: "Janji", href: "/pasien/janji", icon: CalendarDays },
  { label: "Riwayat", href: "/pasien/riwayat", icon: ClipboardList },
  { label: "Profil", href: "/pasien/profil", icon: User },
];

interface PasienNavProps {
  mode: "desktop" | "mobile-bottom" | "mobile-top";
  tertaut?: boolean;
  userEmail?: string;
  patients?: PasienRingkas[];
  activePatientId?: string;
}

export function PasienNav({
  mode,
  tertaut = true,
  userEmail,
  patients = [],
  activePatientId,
}: PasienNavProps) {
  const pathname = usePathname();

  // Bila belum tertaut, menu Janji dan Riwayat disembunyikan
  const items = tertaut
    ? semuaNavItems
    : semuaNavItems.filter((i) => i.href === "/pasien" || i.href === "/pasien/profil");

  const isItemActive = (item: PasienNavItem) => {
    if (item.exact) return pathname === item.href;
    return pathname.startsWith(item.href);
  };

  if (mode === "mobile-top") {
    return (
      <header className="lg:hidden sticky top-0 z-30 bg-card border-b border-line px-4 h-(--tinggi-header-mobile) flex items-center justify-between">
        <Link
          href="/pasien"
          className="text-base font-semibold text-teal-800 tracking-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded-sm"
        >
          PMB Ruswati
        </Link>
        <div className="flex items-center gap-2">
          {patients.length > 0 && (
            <PemilihPasienAktif
              patients={patients}
              activePatientId={activePatientId}
            />
          )}
          {userEmail && patients.length === 0 && (
            <span className="text-xs text-ink-2 truncate max-w-45">
              {userEmail}
            </span>
          )}
        </div>
      </header>
    );
  }

  if (mode === "mobile-bottom") {
    if (isPasienFormPath(pathname)) {
      return null;
    }

    return (
      <nav
        aria-label="Navigasi bawah portal pasien"
        className="fixed bottom-0 inset-x-0 z-40 h-16 bg-card border-t border-line flex items-stretch justify-around px-1 lg:hidden"
      >
        {items.map((item) => {
          const Icon = item.icon;
          const active = isItemActive(item);

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex-1 flex flex-col items-center justify-center min-h-12 py-1 transition-colors select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded-sm ${
                active
                  ? "text-teal-700 font-semibold"
                  : "text-ink-2 hover:text-ink font-medium"
              }`}
            >
              <Icon size={20} aria-hidden />
              <span className="text-xs leading-tight mt-1">
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>
    );
  }

  // Desktop horizontal navbar (>= 1024px)
  return (
    <header className="hidden lg:block sticky top-0 z-30 bg-card border-b border-line">
      <div className="max-w-180 mx-auto px-6 h-16 flex items-center justify-between gap-6">
        <Link
          href="/pasien"
          className="text-lg font-semibold text-teal-800 tracking-tight shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded-sm"
        >
          PMB Ruswati
        </Link>

        <nav aria-label="Navigasi utama portal pasien" className="flex items-center gap-1">
          {items.map((item) => {
            const Icon = item.icon;
            const active = isItemActive(item);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex items-center gap-2 px-3.5 py-2 text-sm rounded-md transition-colors min-h-11 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700 focus-visible:ring-offset-2 ${
                  active
                    ? "bg-teal-50 text-teal-700 font-semibold"
                    : "text-ink-2 hover:text-ink hover:bg-sunken font-medium"
                }`}
              >
                <Icon size={16} aria-hidden />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          {patients.length > 0 && (
            <PemilihPasienAktif
              patients={patients}
              activePatientId={activePatientId}
            />
          )}
          {userEmail && (
            <div className="shrink-0 text-xs text-ink-2 truncate max-w-40">
              {userEmail}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
