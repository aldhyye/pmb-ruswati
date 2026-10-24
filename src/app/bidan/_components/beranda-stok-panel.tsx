import React from "react";
import Link from "next/link";
import { ArrowRight, AlertTriangle, AlertOctagon, Clock, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { denganKembali } from "@/lib/navigasi";
import type { UrgentMedicineItem } from "@/lib/queries/beranda";

interface BerandaStokPanelProps {
  items: UrgentMedicineItem[];
}

export function BerandaStokPanel({ items }: BerandaStokPanelProps) {
  const renderBadge = (item: UrgentMedicineItem) => {
    switch (item.urgencyRank) {
      case 1:
        return (
          <Badge variant="danger" icon={<AlertTriangle size={12} />}>
            Kedaluwarsa
          </Badge>
        );
      case 2:
        return (
          <Badge variant="neutral" icon={<AlertOctagon size={12} />}>
            Habis
          </Badge>
        );
      case 3:
        return (
          <Badge variant="warning" icon={<Clock size={12} />}>
            Hampir exp
          </Badge>
        );
      case 4:
        return (
          <Badge variant="warning" icon={<AlertTriangle size={12} />}>
            Menipis
          </Badge>
        );
      default:
        return (
          <Badge variant="success" icon={<CheckCircle2 size={12} />}>
            Aman
          </Badge>
        );
    }
  };

  return (
    <div className="bg-card border border-line rounded-xl overflow-hidden flex flex-col justify-between h-full">
      {/* Header Panel */}
      <div className="p-4 sm:p-5 border-b border-line flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-ink">
            Perlu perhatian
          </h2>
          <p className="text-xs text-ink-2 mt-0.5">
            Peringatan stok obat mendesak
          </p>
        </div>

        <Link
          href={denganKembali("/bidan/obat", "/bidan")}
          className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded py-1 px-1.5"
        >
          <span>Lihat semua</span>
          <ArrowRight size={13} aria-hidden />
        </Link>
      </div>

      {/* Konten Daftar Obat */}
      <div className="flex-1">
        {items.length === 0 ? (
          <div className="p-8 text-center flex flex-col items-center justify-center min-h-52">
            <div className="w-10 h-10 rounded-full bg-success-bg flex items-center justify-center text-success mb-2">
              <CheckCircle2 size={18} aria-hidden />
            </div>
            <p className="text-xs sm:text-sm text-ink-2">
              Semua persediaan obat dalam batas aman.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-line">
            {items.map((item) => {
              const detailHref = denganKembali(`/bidan/obat/${item.id}`, "/bidan");

              return (
                <div
                  key={item.id}
                  className="p-3.5 sm:p-4 hover:bg-sunken/40 transition-colors flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <Link
                      href={detailHref}
                      className="text-xs sm:text-sm font-semibold text-ink hover:text-teal-700 truncate block"
                    >
                      {item.nama}
                    </Link>
                    <p className="text-[11px] text-ink-2 tabular-nums">
                      Sisa: <span className="font-semibold text-ink">{item.stokTersedia}</span> {item.satuan}
                      {item.stokKedaluwarsa > 0 && (
                        <span className="text-danger font-medium ml-1">
                          ({item.stokKedaluwarsa} kedaluwarsa)
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="shrink-0">{renderBadge(item)}</div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export function BerandaStokPanelSkeleton() {
  return (
    <div className="bg-card border border-line rounded-xl overflow-hidden p-5 space-y-4 animate-pulse">
      <div className="flex items-center justify-between">
        <div className="h-4 bg-sunken rounded w-1/3" />
        <div className="h-3 bg-sunken rounded w-16" />
      </div>
      <div className="space-y-3 pt-2">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-10 bg-sunken rounded" />
        ))}
      </div>
    </div>
  );
}
