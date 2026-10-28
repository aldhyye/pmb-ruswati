"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { formatTanggal } from "@/lib/format";
import { denganKembali } from "@/lib/navigasi";
import { buatRingkasanKunjungan } from "@/lib/kunjungan-summary";
import { Badge } from "@/components/ui/Badge";
import {
  HeartPulse,
  Syringe,
  ShieldCheck,
  Stethoscope,
  ChevronDown,
  ChevronUp,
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

export function TimelineItem({ record, patientId }: TimelineItemProps) {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentUrl = searchParams.toString()
    ? `${pathname}?${searchParams.toString()}`
    : pathname;

  const getBadgeAndIcon = () => {
    switch (record.jenis) {
      case "ANC":
        return {
          badgeIcon: <HeartPulse size={12} />,
          label: "ANC",
          variant: "success" as const,
        };
      case "IMUNISASI":
        return {
          badgeIcon: <Syringe size={12} />,
          label: "Imunisasi",
          variant: "neutral" as const,
        };
      case "KB":
        return {
          badgeIcon: <ShieldCheck size={12} />,
          label: "KB",
          variant: "warning" as const,
        };
      case "UMUM":
        return {
          badgeIcon: <Stethoscope size={12} />,
          label: "Umum",
          variant: "neutral" as const,
        };
    }
  };

  const meta = getBadgeAndIcon();
  const ringkasanText = buatRingkasanKunjungan(record);

  const namaHari = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    timeZone: "Asia/Jakarta",
  }).format(new Date(record.tanggal));

  return (
    <div className="bg-card border border-line rounded-xl p-3 sm:p-3.5 transition-colors">
      {/* Baris Ringkas (Tinggi Tertutup <= 80px) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4">
        {/* Kolom Kiri: Ikon & Badge Jenis + Tanggal Tebal & Hari Kecil */}
        <div className="flex items-center gap-3 shrink-0">
          <Badge variant={meta.variant} icon={meta.badgeIcon}>
            {meta.label}
          </Badge>

          <div className="min-w-24 sm:min-w-28">
            <p className="text-xs sm:text-sm font-semibold text-ink tabular-nums leading-tight">
              {formatTanggal(record.tanggal)}
            </p>
            <p className="text-xs text-ink-2 font-normal leading-tight mt-0.5">
              {namaHari}
            </p>
          </div>
        </div>

        {/* Kolom Tengah: Ringkasan Maksimal 2 Baris */}
        <div className="flex-1 min-w-0">
          <p
            className="text-xs text-ink-2 leading-relaxed line-clamp-2"
            title={ringkasanText}
          >
            {ringkasanText}
          </p>
        </div>

        {/* Kolom Kanan: Tombol Selengkapnya & Detail */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0 self-end sm:self-center">
          <button
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            aria-expanded={isOpen}
            className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded py-1 px-1.5"
          >
            <span>{isOpen ? "Tutup" : "Selengkapnya"}</span>
            {isOpen ? (
              <ChevronUp size={13} aria-hidden />
            ) : (
              <ChevronDown size={13} aria-hidden />
            )}
          </button>

          <Link
            href={denganKembali(
              `/bidan/pasien/${patientId}/kunjungan/${record.id}`,
              currentUrl,
            )}
            className="inline-flex items-center gap-1 text-xs font-semibold text-ink hover:text-teal-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded py-1 px-1.5"
          >
            Detail
          </Link>
        </div>
      </div>

      {/* Rincian di Tempat bila dibuka */}
      {isOpen && (
        <div className="mt-3 pt-3 border-t border-line space-y-3">
          {record.jenis === "ANC" && record.anc && (
            <TimelineSummaryAnc
              anc={record.anc}
              obat={record.obat}
              isOpen={isOpen}
            />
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

          <div className="space-y-1.5 text-xs">
            {record.keluhan && record.jenis !== "UMUM" && (
              <div>
                <span className="font-semibold text-ink block">Keluhan:</span>
                <p className="text-ink-2 leading-relaxed mt-0.5">{record.keluhan}</p>
              </div>
            )}
            {record.tindakan && (
              <div>
                <span className="font-semibold text-ink block">
                  Pelaksanaan/tindakan:
                </span>
                <p className="text-ink-2 leading-relaxed mt-0.5">{record.tindakan}</p>
              </div>
            )}
            {record.catatan && record.jenis !== "UMUM" && (
              <div>
                <span className="font-semibold text-ink block">
                  Catatan Bidan:
                </span>
                <p className="text-ink-2 leading-relaxed mt-0.5">{record.catatan}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
