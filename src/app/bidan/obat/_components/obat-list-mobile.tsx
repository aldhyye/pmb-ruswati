"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { formatTanggalIndo } from "@/lib/format";
import { ObatStatusBadge } from "./obat-status-badge";
import type { MedicineListItem } from "@/lib/queries/obat";
import { ChevronRight, Edit2, PowerOff } from "lucide-react";
import { denganKembali } from "@/lib/navigasi";

interface ObatListMobileProps {
  items: MedicineListItem[];
  onEdit: (item: MedicineListItem) => void;
  onDeactivate: (item: MedicineListItem) => void;
}

export function ObatListMobile({
  items,
  onEdit,
  onDeactivate,
}: ObatListMobileProps) {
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
          className="bg-card border border-line rounded-lg p-4 space-y-3"
        >
          {/* Baris Atas: Nama & Badge */}
          <div className="flex items-start justify-between gap-2">
            <div>
              <Link
                href={denganKembali(`/bidan/obat/${item.id}`, currentUrl)}
                className="font-semibold text-ink hover:text-teal-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded-sm"
              >
                {item.nama}
              </Link>
              <p className="text-xs text-ink-2 mt-0.5">
                Batas min: {item.batasMinimum} {item.satuan}
              </p>
            </div>
            <ObatStatusBadge
              statusStok={item.statusStok}
              statusKedaluwarsa={item.statusKedaluwarsa}
              stokTersedia={item.stokTersedia}
              stokKedaluwarsa={item.stokKedaluwarsa}
              aktif={item.aktif}
            />
          </div>

          {/* Baris Tengah: Stok & Kedaluwarsa */}
          <div className="flex items-baseline justify-between pt-1 border-t border-line/60 text-xs">
            <div>
              <span className="text-ink-2">Stok Tersedia: </span>
              <span className="text-sm font-semibold text-ink tabular-nums">
                {item.stokTersedia} {item.satuan}
              </span>
              {item.stokKedaluwarsa > 0 && (
                <span className="ml-1.5 text-[11px] font-medium text-danger bg-danger-bg px-1.5 py-0.5 rounded-sm">
                  +{item.stokKedaluwarsa} kedaluwarsa
                </span>
              )}
            </div>
            <div className="text-right text-ink-2">
              <span>Kedaluwarsa: </span>
              <span className="font-medium text-ink">
                {item.terdekat ? formatTanggalIndo(item.terdekat) : "—"}
              </span>
            </div>
          </div>

          {/* Baris Bawah: Aksi */}
          <div className="flex items-center justify-between pt-2 border-t border-line/60">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onEdit(item)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-ink bg-sunken rounded-sm hover:bg-line transition-colors"
              >
                <Edit2 size={13} aria-hidden />
                Ubah
              </button>
              <button
                type="button"
                onClick={() => onDeactivate(item)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-danger bg-danger-bg rounded-sm hover:bg-danger/20 transition-colors"
              >
                <PowerOff size={13} aria-hidden />
                Nonaktifkan
              </button>
            </div>
            <Link
              href={denganKembali(`/bidan/obat/${item.id}`, currentUrl)}
              className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-800"
            >
              Detail
              <ChevronRight size={14} aria-hidden />
            </Link>
          </div>
        </div>
      ))}
    </div>
  );
}
