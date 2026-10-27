import Link from "next/link";
import {
  Calendar,
  HeartPulse,
  Syringe,
  ShieldCheck,
  Stethoscope,
  Pill,
  ArrowLeftRight,
  Users,
  CalendarClock,
  ChevronRight,
  type LucideIcon,
} from "lucide-react";
import type { LaporanDefinisi } from "@/lib/laporan/types";
import { daftarLaporanPerKategori } from "@/lib/laporan/registry";

const ICON_MAP: Record<string, LucideIcon> = {
  Calendar,
  HeartPulse,
  Syringe,
  ShieldCheck,
  Stethoscope,
  Pill,
  ArrowLeftRight,
  Users,
  CalendarClock,
};

export function LaporanCardsGrid() {
  const groups = daftarLaporanPerKategori();

  return (
    <div className="space-y-8">
      {Object.entries(groups).map(([kategori, daftar]) => (
        <section key={kategori} className="space-y-3">
          <div className="flex items-center gap-2 border-b border-line pb-2">
            <h2 className="text-base font-semibold text-ink">{kategori}</h2>
            <span className="text-xs px-2 py-0.5 rounded-full bg-sunken text-ink-2 font-medium">
              {daftar.length} laporan
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {daftar.map((lap: LaporanDefinisi) => {
              const Icon = ICON_MAP[lap.iconName] || Calendar;
              return (
                <Link
                  key={lap.id}
                  href={`/bidan/laporan/${lap.id}`}
                  className="group flex flex-col justify-between p-4 bg-card border border-line rounded-xl hover:border-teal-700/50 hover:bg-sunken/40 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-36"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="w-9 h-9 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center">
                        <Icon size={20} aria-hidden />
                      </div>
                      <ChevronRight
                        size={18}
                        className="text-ink-2/60 group-hover:text-teal-700 group-hover:translate-x-0.5 transition-all"
                        aria-hidden
                      />
                    </div>
                    <div>
                      <h3 className="font-semibold text-sm text-ink group-hover:text-teal-700 transition-colors">
                        {lap.judul}
                      </h3>
                      <p className="text-xs text-ink-2 line-clamp-2 mt-1 leading-relaxed">
                        {lap.deskripsi}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-line/60 flex items-center justify-between text-[11px] text-ink-2">
                    <span>Lihat & Ekspor</span>
                    <span className="font-medium text-teal-700 group-hover:underline">
                      Buka &rarr;
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
