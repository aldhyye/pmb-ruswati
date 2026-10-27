"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { formatNomorRm } from "@/lib/nomor-rm";
import { formatUmur } from "@/lib/format";
import { Badge } from "@/components/ui/Badge";
import { UserCheck, UserX, ChevronRight } from "lucide-react";
import { denganKembali } from "@/lib/navigasi";

export interface PatientListItem {
  id: string;
  rmSeq: number;
  nama: string;
  namaOrangTua?: string | null;
  tanggalLahir: Date | string;
  telepon?: string | null;
  userId?: string | null;
  aktif: boolean;
  namaPemilikAkun?: string | null;
}

interface PatientTableDesktopProps {
  patients: PatientListItem[];
}

export function PatientTableDesktop({ patients }: PatientTableDesktopProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentUrl = searchParams.toString()
    ? `${pathname}?${searchParams.toString()}`
    : pathname;

  return (
    <div className="hidden lg:block bg-card border border-line rounded-lg overflow-hidden">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-line bg-sunken text-xs font-semibold uppercase text-ink-2 tracking-wider">
            <th scope="col" className="px-4 py-3.5">
              No. RM
            </th>
            <th scope="col" className="px-4 py-3.5">
              Nama
            </th>
            <th scope="col" className="px-4 py-3.5">
              Umur
            </th>
            <th scope="col" className="px-4 py-3.5">
              Telepon
            </th>
            <th scope="col" className="px-4 py-3.5">
              Akun
            </th>
            <th scope="col" className="px-4 py-3.5 text-right">
              <span className="sr-only">Aksi</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line text-sm text-ink">
          {patients.map((p) => (
            <tr
              key={p.id}
              className="hover:bg-sunken/50 transition-colors group"
            >
              <td className="px-4 py-3.5 font-semibold text-teal-700 tabular-nums">
                {formatNomorRm(p.rmSeq)}
              </td>
              <td className="px-4 py-3.5 font-medium text-ink">
                <div className="flex items-center gap-2">
                  <Link
                    href={denganKembali(`/bidan/pasien/${p.id}`, currentUrl)}
                    className="hover:underline hover:text-teal-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded-sm"
                  >
                    {p.nama}
                  </Link>
                  {!p.aktif && (
                    <Badge variant="neutral" icon={<UserX size={12} />}>
                      Nonaktif
                    </Badge>
                  )}
                </div>
                {p.namaOrangTua && (
                  <p className="text-xs text-ink-2 font-normal mt-0.5">
                    Ortu/wali: {p.namaOrangTua}
                  </p>
                )}
              </td>
              <td className="px-4 py-3.5 tabular-nums text-ink-2">
                {formatUmur(p.tanggalLahir)}
              </td>
              <td className="px-4 py-3.5 tabular-nums text-ink-2">
                {p.telepon || "—"}
              </td>
              <td className="px-4 py-3.5">
                {p.userId ? (
                  <div className="space-y-0.5">
                    <Badge variant="success" icon={<UserCheck size={12} />}>
                      Tertaut
                    </Badge>
                    {p.namaPemilikAkun && (
                      <p
                        className="text-xs text-ink-2 truncate max-w-[160px]"
                        title={`Keluarga: ${p.namaPemilikAkun}`}
                      >
                        Keluarga: <span className="font-medium text-ink">{p.namaPemilikAkun}</span>
                      </p>
                    )}
                  </div>
                ) : (
                  <Badge variant="neutral" icon={<UserX size={12} />}>
                    Tanpa akun
                  </Badge>
                )}
              </td>
              <td className="px-4 py-3.5 text-right">
                <Link
                  href={denganKembali(`/bidan/pasien/${p.id}`, currentUrl)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-800 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded p-1"
                >
                  <span>Lihat detail</span>
                  <ChevronRight size={14} aria-hidden />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
