import React from "react";
import Link from "next/link";
import { ArrowRight, Calendar } from "lucide-react";
import { JenisBadge } from "@/components/patient/JenisBadge";
import { formatNomorRm } from "@/lib/nomor-rm";
import { denganKembali } from "@/lib/navigasi";
import { getTodayJakartaYmd } from "@/lib/periode";
import type { KunjunganHariIniItem } from "@/lib/queries/beranda";

interface BerandaKunjunganPanelProps {
  items: KunjunganHariIniItem[];
}

export function BerandaKunjunganPanel({ items }: BerandaKunjunganPanelProps) {
  const todayYmd = getTodayJakartaYmd();
  const seeAllUrl = denganKembali(
    `/bidan/kunjungan?dari=${todayYmd}&sampai=${todayYmd}`,
    "/bidan",
  );

  return (
    <div className="bg-card border border-line rounded-xl overflow-hidden flex flex-col justify-between h-full">
      {/* Header Panel */}
      <div className="p-4 sm:p-5 border-b border-line flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-ink">
            Kunjungan hari ini
          </h2>
          <p className="text-xs text-ink-2 mt-0.5">
            Pelayanan rekam medis pasien hari ini
          </p>
        </div>

        <Link
          href={seeAllUrl}
          className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded py-1 px-1.5"
        >
          <span>Lihat semua</span>
          <ArrowRight size={13} aria-hidden />
        </Link>
      </div>

      {/* Konten Daftar Kunjungan */}
      <div className="flex-1">
        {items.length === 0 ? (
          <div className="p-8 text-center flex flex-col items-center justify-center min-h-52">
            <div className="w-10 h-10 rounded-full bg-sunken flex items-center justify-center text-ink-2 mb-2">
              <Calendar size={18} aria-hidden />
            </div>
            <p className="text-xs sm:text-sm text-ink-2">
              Belum ada kunjungan hari ini.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-line">
            {items.map((item) => {
              const detailHref = denganKembali(
                `/bidan/pasien/${item.patientId}/kunjungan/${item.id}`,
                "/bidan",
              );

              return (
                <div
                  key={item.id}
                  className="p-3.5 sm:p-4 hover:bg-sunken/40 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-semibold text-ink-2 tabular-nums">
                        {item.jamWib}
                      </span>
                      <span className="text-ink-2 text-xs">•</span>
                      <Link
                        href={detailHref}
                        className="text-xs sm:text-sm font-semibold text-ink hover:text-teal-700 truncate"
                      >
                        {item.patientNama}
                      </Link>
                      <span className="text-xs font-mono text-ink-2 tabular-nums">
                        (RM-{formatNomorRm(item.patientRmSeq)})
                      </span>
                      <JenisBadge jenis={item.jenis} />
                    </div>

                    <p className="text-xs text-ink-2 line-clamp-1">
                      {item.ringkasan}
                    </p>
                  </div>

                  <Link
                    href={detailHref}
                    className="shrink-0 self-end sm:self-center inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-800 p-1 rounded"
                  >
                    <span>Detail</span>
                    <ArrowRight size={13} aria-hidden />
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export function BerandaKunjunganPanelSkeleton() {
  return (
    <div className="bg-card border border-line rounded-xl overflow-hidden p-5 space-y-4 animate-pulse">
      <div className="flex items-center justify-between">
        <div className="h-4 bg-sunken rounded w-1/3" />
        <div className="h-3 bg-sunken rounded w-16" />
      </div>
      <div className="space-y-3 pt-2">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-12 bg-sunken rounded" />
        ))}
      </div>
    </div>
  );
}
