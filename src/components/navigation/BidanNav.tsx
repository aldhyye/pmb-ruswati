"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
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

import { isFormOrWizardPath } from "./bidan-nav-utils";

interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  exact?: boolean;
  disabled?: boolean;
}

const navItems: NavItem[] = [
  {
    label: "Beranda",
    href: "/bidan",
    icon: Home,
    exact: true,
  },
  {
    label: "Jadwal",
    href: "/bidan/jadwal",
    icon: CalendarDays,
  },
  {
    label: "Pasien",
    href: "/bidan/pasien",
    icon: Users,
  },
  {
    label: "Kunjungan",
    href: "/bidan/kunjungan",
    icon: Calendar,
  },
  {
    label: "Obat",
    href: "/bidan/obat",
    icon: Pill,
  },
  {
    label: "Laporan",
    href: "/bidan/laporan",
    icon: FileText,
  },
  {
    label: "Pengaturan",
    href: "/bidan/pengaturan",
    icon: Settings,
  },
];

interface BidanNavProps {
  /** Mode tampilan navigasi: 'desktop' untuk sidebar atau 'mobile' untuk bar bawah */
  mode: "desktop" | "mobile";
}

export function BidanNav({ mode }: BidanNavProps) {
  const pathname = usePathname();

  const isItemActive = (item: NavItem) => {
    if (item.disabled) return false;
    if (item.exact) {
      return pathname === item.href;
    }
    return pathname.startsWith(item.href);
  };

  if (mode === "mobile") {
    if (isFormOrWizardPath(pathname)) {
      return null;
    }

    return (
      <nav
        aria-label="Navigasi bawah mobile"
        className="fixed bottom-0 inset-x-0 z-40 h-16 bg-card border-t border-line flex items-stretch justify-around px-1 lg:hidden"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isItemActive(item);

          if (item.disabled) {
            return (
              <div
                key={item.label}
                aria-disabled="true"
                className="flex-1 flex flex-col items-center justify-center min-h-12 py-1 text-ink-2/40 cursor-not-allowed select-none relative"
              >
                <Icon size={18} aria-hidden />
                <span className="text-[10px] leading-tight font-medium mt-1">
                  {item.label}
                </span>
                <span className="text-[8px] leading-none px-1 py-0.5 rounded-sm bg-sunken text-ink-2 font-normal absolute top-1 right-1">
                  Segera
                </span>
              </div>
            );
          }

          return (
            <Link
              key={item.label}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex-1 flex flex-col items-center justify-center min-h-12 py-1 transition-colors select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded-sm ${
                active
                  ? "text-teal-700 font-semibold"
                  : "text-ink-2 hover:text-ink font-medium"
              }`}
            >
              <Icon size={18} aria-hidden />
              <span className="text-[10px] leading-tight mt-1">
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>
    );
  }

  // Desktop sidebar navigation
  return (
    <nav aria-label="Navigasi utama" className="flex flex-col gap-1 px-3 py-4">
      {navItems.map((item) => {
        const Icon = item.icon;
        const active = isItemActive(item);

        if (item.disabled) {
          return (
            <div
              key={item.label}
              aria-disabled="true"
              className="flex items-center justify-between min-h-12 px-3 py-2 rounded-md text-ink-2/50 text-sm font-medium cursor-not-allowed select-none"
            >
              <div className="flex items-center gap-3">
                <Icon size={18} aria-hidden />
                <span>{item.label}</span>
              </div>
              <span className="text-[10px] px-1.5 py-0.5 rounded-sm bg-sunken text-ink-2 font-medium">
                Segera
              </span>
            </div>
          );
        }

        return (
          <Link
            key={item.label}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 min-h-12 px-3 py-2 rounded-md text-sm transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700 focus-visible:ring-offset-2 ${
              active
                ? "bg-teal-50 text-teal-700 font-semibold"
                : "text-ink hover:bg-sunken font-medium"
            }`}
          >
            <Icon size={18} aria-hidden />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
