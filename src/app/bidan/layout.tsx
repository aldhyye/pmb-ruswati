import { ReactNode } from "react";
import { requireBidan } from "@/lib/auth";
import { BidanNav } from "@/components/navigation/BidanNav";
import { keluarAction } from "./actions";
import { LogOut, UserCheck } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = {
  title: {
    template: "%s | PMB Ruswati",
    default: "Dasbor Bidan | PMB Ruswati",
  },
};

export default async function BidanLayout({
  children,
}: {
  children: ReactNode;
}) {
  const { user } = await requireBidan();

  return (
    <div className="min-h-screen bg-paper flex flex-col lg:flex-row">
      {/* Tautan Lewati ke Konten Utama (elemen fokus pertama) */}
      <a
        href="#konten-utama"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-teal-700 focus:text-white focus:rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-700 text-sm font-medium"
      >
        Lewati ke konten utama
      </a>

      {/* Header Mobile (di atas) */}
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-card border-b border-line">
        <div>
          <p className="text-[10px] uppercase tracking-wider font-semibold text-ink-2">
            Praktik Mandiri Bidan
          </p>
          <p className="text-base font-semibold text-ink">PMB Ruswati</p>
        </div>
        <form action={keluarAction}>
          <button
            type="submit"
            aria-label="Keluar akun"
            className="flex items-center gap-1.5 px-3 min-h-12 text-xs font-medium text-danger hover:bg-danger-bg rounded-md border border-line transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
          >
            <LogOut size={14} aria-hidden />
            <span>Keluar</span>
          </button>
        </form>
      </header>

      {/* Navigasi Samping Desktop (>=1024px: lebar 240px) */}
      <aside
        aria-label="Navigasi Bidan"
        className="hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 bg-card border-r border-line min-h-screen sticky top-0 h-screen"
      >
        {/* Brand Bidan */}
        <div className="p-4 border-b border-line">
          <p className="text-xs font-medium uppercase tracking-wider text-ink-2">
            Praktik Mandiri Bidan
          </p>
          <h2 className="text-lg font-semibold text-ink leading-tight">
            PMB Ruswati
          </h2>
        </div>

        {/* Menu Navigasi Desktop */}
        <div className="flex-1 overflow-y-auto">
          <BidanNav mode="desktop" />
        </div>

        {/* Profil Bidan & Tombol Keluar */}
        <div className="p-3 border-t border-line space-y-3">
          <div className="flex items-center gap-2.5 px-2 py-1">
            <div className="shrink-0 w-8 h-8 rounded-full bg-teal-50 flex items-center justify-center">
              <UserCheck size={16} className="text-teal-700" aria-hidden />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-semibold text-teal-700 uppercase tracking-wide">
                Bidan
              </p>
              <p className="text-xs font-medium text-ink truncate" title={user.email}>
                {user.email}
              </p>
            </div>
          </div>

          <form action={keluarAction}>
            <button
              id="bidan-sidebar-keluar"
              type="submit"
              className="w-full flex items-center justify-center gap-2 min-h-12 px-3 text-xs font-medium text-danger hover:bg-danger-bg rounded-md border border-line transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700 cursor-pointer"
            >
              <LogOut size={14} aria-hidden />
              <span>Keluar</span>
            </button>
          </form>
        </div>
      </aside>

      {/* Area Konten Utama */}
      <main
        id="konten-utama"
        tabIndex={-1}
        className="flex-1 min-w-0 pb-20 lg:pb-8 focus:outline-none"
      >
        {children}
      </main>

      {/* Navigasi Bar Bawah Mobile */}
      <BidanNav mode="mobile" />
    </div>
  );
}
