import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Pagination } from "@/components/list/Pagination";
import { formatTanggal } from "@/lib/format";
import type { RiwayatDaftarItem } from "@/lib/queries/pasien-riwayat";

interface RiwayatListViewProps {
  items: RiwayatDaftarItem[];
  halaman: number;
  totalHalaman: number;
}

export function RiwayatListView({
  items,
  halaman,
  totalHalaman,
}: RiwayatListViewProps) {
  if (items.length === 0) {
    return (
      <div className="p-8 bg-card border border-line rounded-xl text-center">
        <p className="text-sm text-ink-2">Belum ada riwayat pemeriksaan.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="bg-card border border-line rounded-xl divide-y divide-line">
        {items.map((item) => (
          <Link
            key={item.id}
            href={`/pasien/riwayat/${item.id}`}
            className="p-4 flex items-center justify-between gap-3 hover:bg-sunken/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded-sm block"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs text-ink-2 tabular-nums">
                  {formatTanggal(item.tanggal)}
                </span>
                <Badge variant="neutral">{item.jenis}</Badge>
              </div>
              <p className="text-sm font-semibold text-ink leading-snug">
                {item.ringkasan}
              </p>
            </div>

            <ChevronRight
              size={18}
              className="text-line-strong shrink-0"
              aria-hidden
            />
          </Link>
        ))}
      </div>

      <Pagination halaman={halaman} totalHalaman={totalHalaman} />
    </div>
  );
}
