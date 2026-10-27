"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { formatNomorRm } from "@/lib/nomor-rm";
import { formatUmur } from "@/lib/format";
import { Badge } from "@/components/ui/Badge";
import { UserCheck, UserX, ChevronRight } from "lucide-react";
import { denganKembali } from "@/lib/navigasi";
import type { PatientListItem } from "./patient-table-desktop";

interface PatientListMobileProps {
  patients: PatientListItem[];
}

export function PatientListMobile({ patients }: PatientListMobileProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentUrl = searchParams.toString()
    ? `${pathname}?${searchParams.toString()}`
    : pathname;

  return (
    <div className="lg:hidden bg-card border border-line rounded-lg divide-y divide-line overflow-hidden">
      {patients.map((p) => (
        <Link
          key={p.id}
          href={denganKembali(`/bidan/pasien/${p.id}`, currentUrl)}
          className="min-h-14 flex items-center justify-between px-4 py-3 hover:bg-sunken active:bg-sunken transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
        >
          <div className="min-w-0 pr-3">
            <div className="flex items-center gap-1.5 truncate">
              <p className="text-sm font-semibold text-ink truncate">
                {p.nama}
              </p>
              {!p.aktif && (
                <Badge variant="neutral" icon={<UserX size={12} />}>
                  Nonaktif
                </Badge>
              )}
            </div>
            <p className="text-xs text-ink-2 tabular-nums mt-0.5">
              <span className="font-medium text-teal-700">
                {formatNomorRm(p.rmSeq)}
              </span>{" "}
              • {formatUmur(p.tanggalLahir)}
              {p.namaOrangTua ? ` • Ortu: ${p.namaOrangTua}` : ""}
            </p>
            {p.userId && p.namaPemilikAkun && (
              <p className="text-xs text-ink-2 mt-0.5 truncate">
                Keluarga: <span className="font-medium text-ink">{p.namaPemilikAkun}</span>
              </p>
            )}
          </div>
          <div className="shrink-0 flex items-center gap-2">
            {p.userId ? (
              <Badge variant="success" icon={<UserCheck size={12} />}>
                Tertaut
              </Badge>
            ) : (
              <Badge variant="neutral" icon={<UserX size={12} />}>
                Tanpa akun
              </Badge>
            )}
            <ChevronRight size={18} className="text-ink-2" aria-hidden />
          </div>
        </Link>
      ))}
    </div>
  );
}
