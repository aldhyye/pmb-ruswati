"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { formatTanggal, formatJamWib } from "@/lib/format";
import { formatNomorRm } from "@/lib/nomor-rm";
import { JenisBadge } from "@/components/patient/JenisBadge";
import type { RegisterKunjunganItem } from "@/lib/queries/kunjungan";
import { ExternalLink } from "lucide-react";
import { denganKembali } from "@/lib/navigasi";

interface KunjunganTableDesktopProps {
  items: RegisterKunjunganItem[];
}

export function KunjunganTableDesktop({ items }: KunjunganTableDesktopProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentUrl = searchParams.toString()
    ? `${pathname}?${searchParams.toString()}`
    : pathname;

  return (
    <div className="hidden md:block overflow-x-auto border border-line rounded-lg bg-card">
      <table className="w-full text-left text-sm border-collapse">
        <colgroup>
          <col className="w-36" />
          <col className="w-48" />
          <col className="w-28" />
          <col className="w-32" />
          <col />
          <col className="w-24" />
        </colgroup>
        <thead>
          <tr className="border-b border-line bg-sunken/60 text-ink-2 font-medium text-xs">
            <th scope="col" className="px-4 py-3">
              Tanggal & Jam
            </th>
            <th scope="col" className="px-4 py-3">
              Pasien & No. RM
            </th>
            <th scope="col" className="px-4 py-3">
              Usia
            </th>
            <th scope="col" className="px-4 py-3">
              Jenis Kunjungan
            </th>
            <th scope="col" className="px-4 py-3">
              Ringkasan Pelayanan
            </th>
            <th scope="col" className="px-4 py-3 text-right">
              Aksi
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line text-ink">
          {items.map((item) => (
            <tr key={item.id} className="hover:bg-sunken/40 transition-colors">
              <td className="px-4 py-3 align-top whitespace-nowrap">
                <p className="font-medium text-ink tabular-nums">
                  {formatTanggal(item.tanggal)}
                </p>
                <p className="text-xs text-ink-2 tabular-nums mt-0.5">
                  {formatJamWib(item.createdAt)}
                </p>
              </td>

              <td className="px-4 py-3 align-top">
                <Link
                  href={denganKembali(`/bidan/pasien/${item.patientId}`, currentUrl)}
                  className="font-semibold text-teal-700 hover:text-teal-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded"
                >
                  {item.patient.nama}
                </Link>
                <p className="text-xs font-mono text-ink-2 tabular-nums mt-0.5">
                  RM-{formatNomorRm(item.patient.rmSeq)}
                </p>
              </td>

              <td className="px-4 py-3 align-top whitespace-nowrap">
                <span className="text-xs text-ink tabular-nums">
                  {item.usiaDisplay}
                </span>
              </td>

              <td className="px-4 py-3 align-top whitespace-nowrap">
                <JenisBadge jenis={item.jenis} />
              </td>

              <td className="px-4 py-3 align-top text-xs text-ink-2 max-w-xs">
                <p className="text-ink text-xs line-clamp-2">{item.ringkasan}</p>
              </td>

              <td className="px-4 py-3 align-top text-right whitespace-nowrap">
                <Link
                  href={denganKembali(
                    `/bidan/pasien/${item.patientId}/kunjungan/${item.id}`,
                    currentUrl,
                  )}
                  className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-800 px-2.5 py-1.5 rounded-md hover:bg-teal-50 border border-teal-700/30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
                >
                  <span>Detail</span>
                  <ExternalLink size={12} aria-hidden />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
