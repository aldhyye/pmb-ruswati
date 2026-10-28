"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";

import { isFormOrWizardPath, itemNavAktif } from "./bidan-nav-utils";
import { NAV_LAINNYA, NAV_UTAMA } from "./bidan-nav-items";
import { UkuranTeksPilihan } from "@/components/ui/UkuranTeksPilihan";

const KELAS_ITEM_BAR =
  "flex-1 min-w-0 flex flex-col items-center justify-center min-h-12 py-1 transition-colors select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded-sm";

/**
 * Bar navigasi bawah HP: 4 tujuan utama + menu "Lainnya".
 * Menu "Lainnya" berada di atas bar (bar tetap terlihat dan dapat diketuk),
 * ditutup lewat ketuk di luar, tombol Escape, atau saat pindah halaman.
 */
export function BidanNavMobile() {
  const pathname = usePathname();
  const [terbuka, setTerbuka] = useState(false);
  const [ruteSebelumnya, setRuteSebelumnya] = useState(pathname);
  const tombolRef = useRef<HTMLButtonElement>(null);

  if (ruteSebelumnya !== pathname) {
    setRuteSebelumnya(pathname);
    setTerbuka(false);
  }

  useEffect(() => {
    if (!terbuka) return;
    const tutupDenganEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setTerbuka(false);
        tombolRef.current?.focus();
      }
    };
    document.addEventListener("keydown", tutupDenganEscape);
    return () => document.removeEventListener("keydown", tutupDenganEscape);
  }, [terbuka]);

  if (isFormOrWizardPath(pathname)) return null;

  const lainnyaAktif = NAV_LAINNYA.some((item) => itemNavAktif(pathname, item));

  return (
    <>
      {terbuka && (
        <>
          <div
            aria-hidden
            className="fixed inset-x-0 top-0 bottom-16 z-40 bg-ink/30 lg:hidden"
            onClick={() => setTerbuka(false)}
          />
          <div
            id="menu-lainnya-bidan"
            role="dialog"
            aria-label="Menu lainnya"
            className="fixed inset-x-2 bottom-18 z-50 max-h-[calc(100dvh-6rem)] overflow-y-auto rounded-lg border border-line bg-card p-2 lg:hidden"
          >
            <ul className="space-y-1">
              {NAV_LAINNYA.map((item) => {
                const Icon = item.icon;
                const aktif = itemNavAktif(pathname, item);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={aktif ? "page" : undefined}
                      className={`flex items-center gap-3 min-h-12 px-3 rounded-md text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 ${
                        aktif
                          ? "bg-teal-50 text-teal-700 font-semibold"
                          : "text-ink hover:bg-sunken font-medium"
                      }`}
                    >
                      <Icon size={18} aria-hidden />
                      <span>{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <div className="mt-2 border-t border-line px-1 pt-3 pb-1">
              <UkuranTeksPilihan />
            </div>
          </div>
        </>
      )}

      <nav
        aria-label="Navigasi bawah mobile"
        className="fixed bottom-0 inset-x-0 z-40 h-16 bg-card border-t border-line flex items-stretch justify-around px-1 lg:hidden"
      >
        {NAV_UTAMA.map((item) => {
          const Icon = item.icon;
          const aktif = itemNavAktif(pathname, item);
          return (
            <Link
              key={item.label}
              href={item.href}
              aria-current={aktif ? "page" : undefined}
              className={`${KELAS_ITEM_BAR} ${
                aktif ? "text-teal-700 font-semibold" : "text-ink-2 hover:text-ink font-medium"
              }`}
            >
              <Icon size={20} aria-hidden />
              <span className="text-[0.6875rem] leading-tight mt-1 max-w-full truncate">
                {item.label}
              </span>
            </Link>
          );
        })}

        <button
          ref={tombolRef}
          type="button"
          aria-expanded={terbuka}
          aria-controls="menu-lainnya-bidan"
          onClick={() => setTerbuka((v) => !v)}
          className={`${KELAS_ITEM_BAR} cursor-pointer ${
            terbuka || lainnyaAktif
              ? "text-teal-700 font-semibold"
              : "text-ink-2 hover:text-ink font-medium"
          }`}
        >
          <Menu size={20} aria-hidden />
          <span className="text-[0.6875rem] leading-tight mt-1">Lainnya</span>
        </button>
      </nav>
    </>
  );
}
