"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";

import { itemNavAktif } from "./bidan-nav-utils";
import { NAV_SEMUA } from "./bidan-nav-items";

const ID_PANEL = "menu-navigasi-bidan";
const SELEKTOR_FOKUS =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface BidanHeaderMobileProps {
  /** Info akun dan tombol Keluar (dirender server, ditaruh di dasar panel). */
  akun: ReactNode;
}

/**
 * Header HP bidan (< lg): tombol menu di kiri + nama praktik. Panel menu muncul
 * dari kiri dengan lapisan gelap. Satu-satunya elemen fixed yang diizinkan:
 * sengaja, sementara, dan mudah ditutup (tombol X, lapisan gelap, Escape, pindah halaman).
 */
export function BidanHeaderMobile({ akun }: BidanHeaderMobileProps) {
  const pathname = usePathname();
  const [terbuka, setTerbuka] = useState(false);
  const [ruteSebelumnya, setRuteSebelumnya] = useState(pathname);
  const tombolMenuRef = useRef<HTMLButtonElement>(null);
  const tombolTutupRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const pernahTerbuka = useRef(false);

  // Tutup otomatis saat berpindah halaman
  if (ruteSebelumnya !== pathname) {
    setRuteSebelumnya(pathname);
    setTerbuka(false);
  }

  // Fokus: ke panel saat terbuka, kembali ke tombol menu saat tertutup
  useEffect(() => {
    if (terbuka) {
      pernahTerbuka.current = true;
      tombolTutupRef.current?.focus();
    } else if (pernahTerbuka.current) {
      pernahTerbuka.current = false;
      tombolMenuRef.current?.focus();
    }
  }, [terbuka]);

  // Kunci gulir halaman di belakang; dilepas saat tertutup atau komponen dilepas
  useEffect(() => {
    if (!terbuka) return;
    const awal = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = awal;
    };
  }, [terbuka]);

  // Escape menutup
  useEffect(() => {
    if (!terbuka) return;
    const tutupDenganEscape = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") setTerbuka(false);
    };
    document.addEventListener("keydown", tutupDenganEscape);
    return () => document.removeEventListener("keydown", tutupDenganEscape);
  }, [terbuka]);

  // Layar melebar ke desktop: panel HP tersembunyi, jadi tutup agar kunci gulir lepas
  useEffect(() => {
    if (!terbuka || typeof window.matchMedia !== "function") return;
    const media = window.matchMedia("(min-width: 64rem)");
    const saatBerubah = (e: MediaQueryListEvent) => {
      if (e.matches) setTerbuka(false);
    };
    media.addEventListener("change", saatBerubah);
    return () => media.removeEventListener("change", saatBerubah);
  }, [terbuka]);

  // Fokus tidak boleh lolos ke belakang panel
  const jagaFokus = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Tab" || !panelRef.current) return;
    const bisaFokus = Array.from(
      panelRef.current.querySelectorAll<HTMLElement>(SELEKTOR_FOKUS),
    );
    if (bisaFokus.length === 0) return;
    const pertama = bisaFokus[0];
    const terakhir = bisaFokus[bisaFokus.length - 1];
    const aktif = document.activeElement;
    if (e.shiftKey && (aktif === pertama || !panelRef.current.contains(aktif))) {
      e.preventDefault();
      terakhir.focus();
    } else if (!e.shiftKey && (aktif === terakhir || !panelRef.current.contains(aktif))) {
      e.preventDefault();
      pertama.focus();
    }
  };

  return (
    <header className="lg:hidden sticky top-0 z-30 flex h-(--tinggi-header-mobile) items-center gap-1 px-2 bg-card border-b border-line">
      <button
        ref={tombolMenuRef}
        type="button"
        aria-label="Buka menu"
        aria-expanded={terbuka}
        aria-controls={ID_PANEL}
        onClick={() => setTerbuka(true)}
        className="shrink-0 flex h-11 w-11 items-center justify-center rounded-md text-ink hover:bg-sunken focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700 cursor-pointer"
      >
        <Menu size={22} aria-hidden />
      </button>
      <p className="min-w-0 text-base font-semibold text-ink truncate">PMB Ruswati</p>

      {terbuka && (
        <>
          <div
            data-testid="lapisan-menu"
            aria-hidden
            className="fixed inset-0 z-40 bg-ink/40"
            onClick={() => setTerbuka(false)}
          />
          <div
            id={ID_PANEL}
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label="Menu navigasi bidan"
            onKeyDown={jagaFokus}
            className="fixed inset-y-0 left-0 z-50 flex h-dvh max-h-dvh w-4/5 max-w-80 flex-col border-r border-line bg-card"
          >
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-line py-1 pl-4 pr-1">
              <p className="min-w-0 text-base font-semibold text-ink truncate">
                PMB Ruswati
              </p>
              <button
                ref={tombolTutupRef}
                type="button"
                aria-label="Tutup menu"
                onClick={() => setTerbuka(false)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-ink-2 hover:bg-sunken hover:text-ink focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700 cursor-pointer"
              >
                <X size={20} aria-hidden />
              </button>
            </div>

            <nav
              aria-label="Menu utama bidan"
              className="min-h-0 flex-1 overflow-y-auto px-3 py-3"
            >
              <ul className="space-y-1">
                {NAV_SEMUA.map((item) => {
                  const Icon = item.icon;
                  const aktif = itemNavAktif(pathname, item);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={aktif ? "page" : undefined}
                        className={`flex items-center gap-3 min-h-12 px-3 rounded-md text-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700 ${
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
            </nav>

            <div className="shrink-0 space-y-3 border-t border-line p-3">{akun}</div>
          </div>
        </>
      )}
    </header>
  );
}
