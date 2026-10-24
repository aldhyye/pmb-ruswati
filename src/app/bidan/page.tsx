import { Suspense } from "react";
import { requireBidan } from "@/lib/auth";
import { dapatkanSapaanWib, formatTanggalLengkapWib } from "@/lib/waktu-wib";
import {
  getBerandaStats,
  getBerandaKunjunganHariIni,
  getBerandaObatMendesak,
  getBerandaChart7Hari,
  type BerandaStats,
  type KunjunganHariIniItem,
  type UrgentMedicineItem,
  type ChartDayItem,
} from "@/lib/queries/beranda";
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
import {
  BerandaChartPanel,
  BerandaChartPanelSkeleton,
} from "./_components/beranda-chart-panel";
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

async function StokPerluPerhatianSection() {
  let items: UrgentMedicineItem[] | null = null;
  try {
    items = await getBerandaObatMendesak();
  } catch {
    items = null;
  }

  if (!items) {
    return <PanelErrorFallback />;
  }

  return <BerandaStokPanel items={items} />;
}

async function Chart7HariSection() {
  let days: ChartDayItem[] | null = null;
  try {
    days = await getBerandaChart7Hari();
  } catch {
    days = null;
  }

  if (!days) {
    return <PanelErrorFallback />;
  }

  return <BerandaChartPanel days={days} />;
}

export default async function BidanPage() {
  // 1. Keamanan: wajib peran BIDAN
  await requireBidan();

  // 2. Hitung waktu WIB di sisi server (bebas masalah hidrasi)
  const now = new Date();
  const sapaan = dapatkanSapaanWib(now);
  const tanggalLengkap = formatTanggalLengkapWib(now);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      {/* Kepala Halaman: Sapaan, Tanggal, & Pencarian Pasien */}
      <BerandaHeader sapaan={sapaan} tanggalLengkap={tanggalLengkap} />

      {/* Baris 1: 4 Kartu Angka Ringkas */}
      <Suspense fallback={<BerandaStatsCardsSkeleton />}>
        <StatsSection />
      </Suspense>

      {/* Baris 2: Kunjungan Hari Ini (2/3) & Perlu Perhatian (1/3) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        <div className="lg:col-span-2">
          <Suspense fallback={<BerandaKunjunganPanelSkeleton />}>
            <KunjunganHariIniSection />
          </Suspense>
        </div>
        <div className="lg:col-span-1">
          <Suspense fallback={<BerandaStokPanelSkeleton />}>
            <StokPerluPerhatianSection />
          </Suspense>
        </div>
      </div>

      {/* Baris 3: Diagram Batang Kunjungan 7 Hari Terakhir */}
      <Suspense fallback={<BerandaChartPanelSkeleton />}>
        <Chart7HariSection />
      </Suspense>
    </div>
  );
}
