"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { formatTanggalIndo } from "@/lib/format";
import { ObatStatusBadge } from "./obat-status-badge";
import type { MedicineListItem } from "@/lib/queries/obat";
import { ChevronRight, Edit2, PowerOff } from "lucide-react";
import { denganKembali } from "@/lib/navigasi";

interface ObatTableDesktopProps {
  items: MedicineListItem[];
  onEdit: (item: MedicineListItem) => void;
  onDeactivate: (item: MedicineListItem) => void;
}

export function ObatTableDesktop({
  items,
  onEdit,
  onDeactivate,
}: ObatTableDesktopProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentUrl = searchParams.toString()
    ? `${pathname}?${searchParams.toString()}`
    : pathname;
  return (
    <div className="hidden md:block bg-card border border-line rounded-lg overflow-hidden">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-line bg-sunken/60 text-xs font-semibold text-ink-2 uppercase tracking-wider">
            <th className="py-3 px-4">Nama Obat</th>
            <th className="py-3 px-4">Stok Tersedia</th>
            <th className="py-3 px-4">Batas Min</th>
            <th className="py-3 px-4">Kedaluwarsa Terdekat</th>
            <th className="py-3 px-4">Status</th>
            <th className="py-3 px-4 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line text-sm">
          {items.map((item) => (
            <tr
              key={item.id}
              className="hover:bg-sunken/30 transition-colors group"
            >
              {/* Nama Obat */}
              <td className="py-3.5 px-4">
                <Link
                  href={denganKembali(`/bidan/obat/${item.id}`, currentUrl)}
                  className="font-medium text-ink group-hover:text-teal-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded-sm"
                >
                  {item.nama}
                </Link>
              </td>

              {/* Stok Tersedia (angka besar + satuan, bila ada batch kedaluwarsa tampil +40 kedaluwarsa) */}
              <td className="py-3.5 px-4 tabular-nums">
                <div className="flex items-baseline gap-1.5 flex-wrap">
                  <span className="text-base font-semibold text-ink">
                    {item.stokTersedia}
                  </span>
                  <span className="text-xs text-ink-2">{item.satuan}</span>
                  {item.stokKedaluwarsa > 0 && (
                    <span className="text-xs font-medium text-danger bg-danger-bg px-1.5 py-0.5 rounded-sm">
                      +{item.stokKedaluwarsa} kedaluwarsa
                    </span>
                  )}
                </div>
              </td>

              {/* Batas Minimum */}
              <td className="py-3.5 px-4 tabular-nums text-ink-2">
                {item.batasMinimum} {item.satuan}
              </td>

              {/* Kedaluwarsa Terdekat */}
              <td className="py-3.5 px-4 text-ink-2">
                {item.terdekat ? formatTanggalIndo(item.terdekat) : "—"}
              </td>

              {/* Badge Status */}
              <td className="py-3.5 px-4">
                <ObatStatusBadge
                  statusStok={item.statusStok}
                  statusKedaluwarsa={item.statusKedaluwarsa}
                  stokTersedia={item.stokTersedia}
                  stokKedaluwarsa={item.stokKedaluwarsa}
                  aktif={item.aktif}
                />
              </td>

              {/* Aksi */}
              <td className="py-3.5 px-4 text-right">
                <div className="flex items-center justify-end gap-1">
                  <button
                    type="button"
                    onClick={() => onEdit(item)}
                    title="Ubah obat"
                    className="p-1.5 rounded-sm text-ink-2 hover:text-ink hover:bg-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
                  >
                    <Edit2 size={16} aria-hidden />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeactivate(item)}
                    title="Nonaktifkan obat"
                    className="p-1.5 rounded-sm text-ink-2 hover:text-danger hover:bg-danger-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
                  >
                    <PowerOff size={16} aria-hidden />
                  </button>
                  <Link
                    href={denganKembali(`/bidan/obat/${item.id}`, currentUrl)}
                    title="Lihat detail"
                    className="p-1.5 rounded-sm text-ink-2 hover:text-teal-700 hover:bg-teal-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
                  >
                    <ChevronRight size={16} aria-hidden />
                  </Link>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
