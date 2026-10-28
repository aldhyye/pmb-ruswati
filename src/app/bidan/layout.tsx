import { ReactNode } from "react";
import { requireBidan } from "@/lib/auth";
import { BidanNav } from "@/components/navigation/BidanNav";
import { BidanHeaderMobile } from "@/components/navigation/BidanHeaderMobile";
import { BidanAkunInfo } from "./_components/bidan-akun-info";
import { LogoutButton } from "@/components/navigation/LogoutButton";
import { keluarAction } from "./actions";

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
    <div className="min-h-dvh bg-paper flex flex-col lg:flex-row">
      {/* Tautan Lewati ke Konten Utama (elemen fokus pertama) */}
      <a
        href="#konten-utama"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-teal-700 focus:text-white focus:rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-700 text-sm font-medium"
      >
        Lewati ke konten utama
      </a>

      {/* Header Mobile: tombol menu di kiri, panel menu dari kiri (hanya < lg) */}
      <BidanHeaderMobile
        akun={
          <>
            <BidanAkunInfo email={user.email} />
            <form action={keluarAction}>
              <LogoutButton id="bidan-menu-keluar" variant="sidebar" />
            </form>
          </>
        }
      />

      {/* Navigasi Samping Desktop (>=1024px: lebar 240px) */}
      <aside
        aria-label="Navigasi Bidan"
        className="hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 bg-card border-r border-line min-h-dvh sticky top-0 h-dvh"
      >
        {/* Brand Bidan */}
        <div className="p-4 border-b border-line">
          <h2 className="text-base font-semibold text-ink truncate leading-tight">
            PMB Ruswati
          </h2>
        </div>

        {/* Menu Navigasi Desktop */}
        <div className="flex-1 overflow-y-auto">
          <BidanNav />
        </div>

        {/* Profil Bidan & Tombol Keluar */}
        <div className="p-3 border-t border-line space-y-3">
          <BidanAkunInfo email={user.email} />

          <form action={keluarAction}>
            <LogoutButton id="bidan-sidebar-keluar" variant="sidebar" />
          </form>
        </div>
      </aside>

      {/* Area Konten Utama (tanpa ruang cadangan di bawah: tidak ada bar bawah) */}
      <main
        id="konten-utama"
        tabIndex={-1}
        className="flex-1 min-w-0 pb-6 lg:pb-8 focus:outline-none"
      >
        {children}
      </main>
    </div>
  );
}
