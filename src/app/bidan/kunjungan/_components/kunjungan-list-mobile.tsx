"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { formatTanggal, formatJamWib } from "@/lib/format";
import { formatNomorRm } from "@/lib/nomor-rm";
import { JenisBadge } from "@/components/patient/JenisBadge";
import type { RegisterKunjunganItem } from "@/lib/queries/kunjungan";
import { ChevronRight } from "lucide-react";
import { denganKembali } from "@/lib/navigasi";

interface KunjunganListMobileProps {
  items: RegisterKunjunganItem[];
}

export function KunjunganListMobile({ items }: KunjunganListMobileProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentUrl = searchParams.toString()
    ? `${pathname}?${searchParams.toString()}`
    : pathname;

  return (
    <div className="md:hidden space-y-3">
      {items.map((item) => (
        <div
          key={item.id}
          className="bg-card border border-line rounded-lg p-4 space-y-2.5 transition-colors"
        >
          {/* Baris Atas: Tanggal, Jam, dan Badge Jenis */}
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs text-ink-2 tabular-nums">
              <span className="font-semibold text-ink">
                {formatTanggal(item.tanggal)}
              </span>
              <span className="mx-1">•</span>
              <span>{formatJamWib(item.createdAt)}</span>
            </div>
            <JenisBadge jenis={item.jenis} />
          </div>

          {/* Pasien dan Nomor RM */}
          <div>
            <Link
              href={denganKembali(`/bidan/pasien/${item.patientId}`, currentUrl)}
              className="text-base font-semibold text-ink hover:text-teal-700 leading-snug"
            >
              {item.patient.nama}
            </Link>
            <p className="text-xs font-mono text-ink-2 tabular-nums mt-0.5">
              RM-{formatNomorRm(item.patient.rmSeq)} • {item.usiaDisplay}
            </p>
          </div>

          {/* Ringkasan Singkat Pelayanan */}
          <p className="text-xs text-ink-2 bg-sunken/60 p-2 rounded-md leading-relaxed">
            {item.ringkasan}
          </p>

          {/* Tautan Detail Kunjungan */}
          <div className="pt-1 border-t border-line">
            <Link
              href={denganKembali(
                `/bidan/pasien/${item.patientId}/kunjungan/${item.id}`,
                currentUrl,
              )}
              className="w-full min-h-12 flex items-center justify-between text-xs font-medium text-teal-700 hover:text-teal-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded-md"
            >
              <span>Lihat Detail Kunjungan</span>
              <ChevronRight size={16} aria-hidden />
            </Link>
          </div>
        </div>
      ))}
    </div>
  );
}
