import { Suspense } from "react";
import { requireBidan } from "@/lib/auth";
import { formatTanggalLengkapWib } from "@/lib/waktu-wib";
import {
  getBerandaStats,
  getBerandaKunjunganHariIni,
  type BerandaStats,
  type KunjunganHariIniItem,
} from "@/lib/queries/beranda";
import {
  getBerandaPerluPerhatian,
  type PerluPerhatianItem,
} from "@/lib/queries/perlu-perhatian";
import { BerandaHeader } from "./_components/beranda-header";
import {
  BerandaStatsCards,
  BerandaStatsCardsSkeleton,
} from "./_components/beranda-stats-cards";
import {
  BerandaKunjunganPanel,
  BerandaKunjunganPanelSkeleton,
} from "./_components/beranda-kunjungan-panel";
import {
  BerandaStokPanel,
  BerandaStokPanelSkeleton,
} from "./_components/beranda-stok-panel";
import { PanelErrorFallback } from "./_components/panel-error-fallback";

export const metadata = { title: "Beranda Bidan" };

async function StatsSection() {
  let stats: BerandaStats | null = null;
  try {
    stats = await getBerandaStats();
  } catch {
    stats = null;
  }

  if (!stats) {
    return <PanelErrorFallback />;
  }

  return <BerandaStatsCards stats={stats} />;
}

async function KunjunganHariIniSection() {
  let items: KunjunganHariIniItem[] | null = null;
  try {
    items = await getBerandaKunjunganHariIni();
  } catch {
    items = null;
  }

  if (!items) {
    return <PanelErrorFallback />;
  }

  return <BerandaKunjunganPanel items={items} />;
}

async function PerluPerhatianSection() {
  let items: PerluPerhatianItem[] | null = null;
  try {
    items = await getBerandaPerluPerhatian();
  } catch {
    items = null;
  }

  if (!items) {
    return <PanelErrorFallback />;
  }

  return <BerandaStokPanel items={items} />;
}

export default async function BidanPage() {
  // 1. Keamanan: wajib peran BIDAN
  await requireBidan();

  // 2. Hitung tanggal lengkap di zona Asia/Jakarta
  const tanggalLengkap = formatTanggalLengkapWib(new Date());

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6 lg:space-y-8">
      {/* (1) PageHeader: judul 'Beranda' dan tanggal kecil ink-2 */}
      <BerandaHeader tanggalLengkap={tanggalLengkap} />

      {/* (2) Tiga angka ringkas: Desktop 3 kartu, HP 1 kartu 3 baris */}
      <Suspense fallback={<BerandaStatsCardsSkeleton />}>
        <StatsSection />
      </Suspense>

      {/* (3) Dua panel: Kunjungan Hari Ini (3/5) & Perlu Perhatian (2/5) */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-stretch">
        <div className="lg:col-span-3">
          <Suspense fallback={<BerandaKunjunganPanelSkeleton />}>
            <KunjunganHariIniSection />
          </Suspense>
        </div>
        <div className="lg:col-span-2">
          <Suspense fallback={<BerandaStokPanelSkeleton />}>
            <PerluPerhatianSection />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
