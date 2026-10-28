"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { itemNavAktif } from "./bidan-nav-utils";
import { NAV_SEMUA } from "./bidan-nav-items";
import { BidanNavMobile } from "./BidanNavMobile";

interface BidanNavProps {
  /** Mode tampilan navigasi: 'desktop' untuk sidebar atau 'mobile' untuk bar bawah */
  mode: "desktop" | "mobile";
}

export function BidanNav({ mode }: BidanNavProps) {
  const pathname = usePathname();

  if (mode === "mobile") {
    return <BidanNavMobile />;
  }

  // Desktop sidebar navigation
  return (
    <nav aria-label="Navigasi utama" className="flex flex-col gap-1 px-3 py-4">
      {NAV_SEMUA.map((item) => {
        const Icon = item.icon;
        const active = itemNavAktif(pathname, item);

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
