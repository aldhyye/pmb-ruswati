import React from "react";
import type { BerandaStats } from "@/lib/queries/beranda";

interface BerandaStatsCardsProps {
  stats: BerandaStats;
}

export function BerandaStatsCards({ stats }: BerandaStatsCardsProps) {
  const { anc, imunisasi, kb, umum } = stats.kunjunganHariIniBreakdown;
  const breakdownText = `ANC ${anc} · Imunisasi ${imunisasi} · KB ${kb} · Umum ${umum}`;

  return (
    <div>
      {/* Desktop View: Tiga Kartu Sejajar */}
      <div className="hidden md:grid md:grid-cols-3 gap-4">
        {/* Kartu 1: Kunjungan Hari Ini */}
        <div className="bg-card border border-line rounded-xl p-5 flex flex-col justify-between">
          <div>
            <span className="text-xs font-medium text-ink-2 block">
              Kunjungan hari ini
            </span>
            <p className="text-2xl sm:text-3xl font-semibold text-ink tabular-nums mt-1">
              {stats.kunjunganHariIniTotal}
            </p>
          </div>
          <p
            className="text-xs text-ink-2 tabular-nums mt-2 truncate"
            title={breakdownText}
          >
            {breakdownText}
          </p>
        </div>

        {/* Kartu 2: Pasien Baru Bulan Ini */}
        <div className="bg-card border border-line rounded-xl p-5 flex flex-col justify-between">
          <div>
            <span className="text-xs font-medium text-ink-2 block">
              Pasien baru bulan ini
            </span>
            <p className="text-2xl sm:text-3xl font-semibold text-ink tabular-nums mt-1">
              {stats.pasienBaruBulanIniTotal}
            </p>
          </div>
          <p className="text-xs text-ink-2 mt-2">
            Pendaftaran rekam medis
          </p>
        </div>

        {/* Kartu 3: Stok Perlu Perhatian */}
        <div className="bg-card border border-line rounded-xl p-5 flex flex-col justify-between">
          <div>
            <span className="text-xs font-medium text-ink-2 block">
              Stok perlu perhatian
            </span>
            <p
              className={`text-2xl sm:text-3xl font-semibold tabular-nums mt-1 ${
                stats.stokPerluPerhatianTotal > 0 ? "text-danger" : "text-ink"
              }`}
            >
              {stats.stokPerluPerhatianTotal}
            </p>
          </div>
          <p className="text-xs text-ink-2 mt-2">
            Menipis, habis, atau exp
          </p>
        </div>
      </div>

      {/* HP View: SATU Kartu Berisi Tiga Baris */}
      <div className="md:hidden bg-card border border-line rounded-xl divide-y divide-line overflow-hidden">
        {/* Baris 1: Kunjungan Hari Ini */}
        <div className="p-4 flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <span className="text-xs font-medium text-ink block">
              Kunjungan hari ini
            </span>
            <span
              className="text-xs text-ink-2 tabular-nums block mt-0.5 truncate"
              title={breakdownText}
            >
              {breakdownText}
            </span>
          </div>
          <span className="text-xl font-semibold text-ink tabular-nums shrink-0">
            {stats.kunjunganHariIniTotal}
          </span>
        </div>

        {/* Baris 2: Pasien Baru Bulan Ini */}
        <div className="p-4 flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <span className="text-xs font-medium text-ink block">
              Pasien baru bulan ini
            </span>
            <span className="text-xs text-ink-2 block mt-0.5">
              Pendaftaran rekam medis
            </span>
          </div>
          <span className="text-xl font-semibold text-ink tabular-nums shrink-0">
            {stats.pasienBaruBulanIniTotal}
          </span>
        </div>

        {/* Baris 3: Stok Perlu Perhatian */}
        <div className="p-4 flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <span className="text-xs font-medium text-ink block">
              Stok perlu perhatian
            </span>
            <span className="text-xs text-ink-2 block mt-0.5">
              Menipis, habis, atau exp
            </span>
          </div>
          <span
            className={`text-xl font-semibold tabular-nums shrink-0 ${
              stats.stokPerluPerhatianTotal > 0 ? "text-danger" : "text-ink"
            }`}
          >
            {stats.stokPerluPerhatianTotal}
          </span>
        </div>
      </div>
    </div>
  );
}

export function BerandaStatsCardsSkeleton() {
  return (
    <div>
      {/* Desktop Skeleton */}
      <div className="hidden md:grid md:grid-cols-3 gap-4 animate-pulse">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="bg-card border border-line rounded-xl p-5 h-28 space-y-3"
          >
            <div className="h-3 bg-sunken rounded w-2/3" />
            <div className="h-7 bg-sunken rounded w-1/2" />
            <div className="h-2.5 bg-sunken rounded w-4/5" />
          </div>
        ))}
      </div>

      {/* HP Skeleton */}
      <div className="md:hidden bg-card border border-line rounded-xl divide-y divide-line overflow-hidden animate-pulse">
        {[1, 2, 3].map((i) => (
          <div key={i} className="p-4 flex items-center justify-between gap-3">
            <div className="space-y-1.5 flex-1">
              <div className="h-3 bg-sunken rounded w-1/3" />
              <div className="h-2.5 bg-sunken rounded w-1/2" />
            </div>
            <div className="h-6 w-8 bg-sunken rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}
