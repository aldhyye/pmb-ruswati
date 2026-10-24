"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { formatTanggal } from "@/lib/format";
import { denganKembali } from "@/lib/navigasi";
import { Badge } from "@/components/ui/Badge";
import {
  HeartPulse,
  Syringe,
  ShieldCheck,
  Stethoscope,
  ChevronDown,
  ChevronUp,
  ExternalLink,
} from "lucide-react";
import type { TimelineRecordItem } from "./timeline/types";
import { TimelineSummaryAnc } from "./timeline/timeline-summary-anc";
import { TimelineSummaryImunisasi } from "./timeline/timeline-summary-imunisasi";
import { TimelineSummaryKb } from "./timeline/timeline-summary-kb";
import { TimelineSummaryUmum } from "./timeline/timeline-summary-umum";

export type { TimelineRecordItem };

interface TimelineItemProps {
  record: TimelineRecordItem;
  patientId: string;
  isFirst?: boolean;
}

export function TimelineItem({ record, patientId, isFirst }: TimelineItemProps) {
  const [isOpen, setIsOpen] = useState(isFirst ?? false);
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentUrl = searchParams.toString()
    ? `${pathname}?${searchParams.toString()}`
    : pathname;

  const getBadgeAndIcon = () => {
    switch (record.jenis) {
      case "ANC":
        return {
          icon: <HeartPulse size={13} />,
          badgeIcon: <HeartPulse size={12} />,
          label: "ANC",
          variant: "success" as const,
        };
      case "IMUNISASI":
        return {
          icon: <Syringe size={13} />,
          badgeIcon: <Syringe size={12} />,
          label: "Imunisasi",
          variant: "neutral" as const,
        };
      case "KB":
        return {
          icon: <ShieldCheck size={13} />,
          badgeIcon: <ShieldCheck size={12} />,
          label: "KB",
          variant: "warning" as const,
        };
      case "UMUM":
        return {
          icon: <Stethoscope size={13} />,
          badgeIcon: <Stethoscope size={12} />,
          label: "Umum",
          variant: "neutral" as const,
        };
    }
  };

  const meta = getBadgeAndIcon();

  return (
    <div className="relative pl-7 sm:pl-8 pb-8 last:pb-2 group">
      {/* Garis Vertikal Timeline */}
      <div
        className="absolute left-3 top-3.5 bottom-0 w-px bg-line group-last:hidden"
        aria-hidden="true"
      />

      {/* Titik / Icon Node */}
      <div
        className="absolute left-0 top-1 w-6 h-6 rounded-full bg-teal-50 border border-teal-700 flex items-center justify-center text-teal-700 shrink-0"
        aria-hidden="true"
      >
        {meta.icon}
      </div>

      {/* Kartu Konten Kunjungan */}
      <div className="bg-card border border-line rounded-lg p-4 sm:p-5 space-y-3 transition-colors">
        {/* Header Item: Tanggal & Badge Jenis Kunjungan */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Badge variant={meta.variant} icon={meta.badgeIcon}>
              {meta.label}
            </Badge>
            <span className="text-xs sm:text-sm font-semibold text-ink tabular-nums">
              {formatTanggal(record.tanggal)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href={denganKembali(
                `/bidan/pasien/${patientId}/kunjungan/${record.id}`,
                currentUrl,
              )}
              className="inline-flex items-center gap-1 text-xs font-medium text-ink-2 hover:text-teal-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded p-1"
            >
              <span>Detail</span>
              <ExternalLink size={13} aria-hidden />
            </Link>

            <button
              type="button"
              onClick={() => setIsOpen((prev) => !prev)}
              aria-expanded={isOpen}
              className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded p-1"
            >
              <span>{isOpen ? "Tutup" : "Buka"}</span>
              {isOpen ? <ChevronUp size={14} aria-hidden /> : <ChevronDown size={14} aria-hidden />}
            </button>
          </div>
        </div>

        {/* Konten Khusus Tiap Jenis Kunjungan */}
        {record.jenis === "ANC" && record.anc && (
          <TimelineSummaryAnc anc={record.anc} isOpen={isOpen} />
        )}

        {record.jenis === "IMUNISASI" && record.imunisasi && (
          <TimelineSummaryImunisasi imunisasi={record.imunisasi} isOpen={isOpen} />
        )}

        {record.jenis === "KB" && record.kb && (
          <TimelineSummaryKb kb={record.kb} isOpen={isOpen} />
        )}

        {record.jenis === "UMUM" && (
          <TimelineSummaryUmum
            keluhan={record.keluhan}
            umum={record.umum}
            obat={record.obat}
            isOpen={isOpen}
          />
        )}

        {/* Keluhan, Tindakan, Catatan Umum bila dibuka */}
        {isOpen && (
          <div className="pt-2 border-t border-line space-y-2 text-xs">
            {record.keluhan && record.jenis !== "UMUM" && (
              <div>
                <span className="font-semibold text-ink text-xs block">Keluhan:</span>
                <p className="text-ink-2 text-xs leading-relaxed mt-0.5">{record.keluhan}</p>
              </div>
            )}
            {record.tindakan && (
              <div>
                <span className="font-semibold text-ink text-xs block">Pelaksanaan/tindakan:</span>
                <p className="text-ink-2 text-xs leading-relaxed mt-0.5">{record.tindakan}</p>
              </div>
            )}
            {record.catatan && record.jenis !== "UMUM" && (
              <div>
                <span className="font-semibold text-ink text-xs block">Catatan Bidan:</span>
                <p className="text-ink-2 text-xs leading-relaxed mt-0.5">{record.catatan}</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
