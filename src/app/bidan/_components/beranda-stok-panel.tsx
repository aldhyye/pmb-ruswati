import React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  AlertOctagon,
  Clock,
  UserCheck,
  CheckCircle2,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import type { PerluPerhatianItem } from "@/lib/queries/perlu-perhatian";

interface BerandaStokPanelProps {
  items: PerluPerhatianItem[];
}

export function BerandaStokPanel({ items }: BerandaStokPanelProps) {
  const renderBadge = (item: PerluPerhatianItem) => {
    let icon = <CheckCircle2 size={12} />;
    if (item.badgeIcon === "alert-triangle") {
      icon = <AlertTriangle size={12} />;
    } else if (item.badgeIcon === "alert-octagon") {
      icon = <AlertOctagon size={12} />;
    } else if (item.badgeIcon === "clock") {
      icon = <Clock size={12} />;
    } else if (item.badgeIcon === "user-check") {
      icon = <UserCheck size={12} />;
    }

    return (
      <Badge variant={item.badgeVariant} icon={icon}>
        {item.badgeText}
      </Badge>
    );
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
            Pemberitahuan operasional mendesak
          </p>
        </div>
      </div>

      {/* Konten Daftar Item */}
      <div className="flex-1">
        {items.length === 0 ? (
          <div className="p-8 text-center flex flex-col items-center justify-center min-h-52">
            <div className="w-10 h-10 rounded-full bg-success-bg flex items-center justify-center text-success mb-2">
              <CheckCircle2 size={18} aria-hidden />
            </div>
            <p className="text-xs sm:text-sm text-ink-2">
              Semua operasional dan persediaan dalam batas aman.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-line">
            {items.map((item) => (
              <div
                key={item.id}
                className="p-3.5 sm:p-4 hover:bg-sunken/40 transition-colors flex items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <Link
                    href={item.href}
                    className="text-xs sm:text-sm font-semibold text-ink hover:text-teal-700 truncate block"
                  >
                    {item.judul}
                  </Link>
                  {item.subjudul && (
                    <p className="text-[11px] text-ink-2 tabular-nums">
                      {item.subjudul}
                    </p>
                  )}
                  {item.daftarTanggal && item.daftarTanggal.length > 1 && (
                    <div className="flex flex-wrap gap-1.5 pt-1.5">
                      {item.daftarTanggal.map((dt) => (
                        <Link
                          key={dt.tanggalYmd}
                          href={dt.href}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] bg-sunken text-teal-800 hover:bg-teal-50 hover:text-teal-900 border border-line transition-colors"
                        >
                          <span className="font-semibold">{dt.jumlah} janji</span>
                          <span>({dt.tanggalLabel.split(",")[0]})</span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                <div className="shrink-0">{renderBadge(item)}</div>
              </div>
            ))}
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
