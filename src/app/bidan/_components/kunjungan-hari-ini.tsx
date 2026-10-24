import React from "react";
import Link from "next/link";
import { formatJamWib } from "@/lib/format";
import { formatNomorRm } from "@/lib/nomor-rm";
import { JenisBadge } from "@/components/patient/JenisBadge";
import { ArrowRight, Calendar, ExternalLink } from "lucide-react";

interface KunjunganHariIniItem {
  id: string;
  patientId: string;
  tanggal: Date;
  createdAt: Date;
  jenis: string;
  ringkasan: string;
  patient: {
    id: string;
    nama: string;
    rmSeq: number;
  };
}

interface KunjunganHariIniSectionProps {
  total: number;
  items: KunjunganHariIniItem[];
  todayYmd: string;
}

export function KunjunganHariIniSection({
  total,
  items,
  todayYmd,
}: KunjunganHariIniSectionProps) {
  const lihatSemuaHref = `/bidan/kunjungan?dari=${todayYmd}&sampai=${todayYmd}`;

  return (
    <div className="bg-card border border-line rounded-lg p-5 space-y-4">
      {/* Header Bagian */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-md bg-teal-50 text-teal-700 flex items-center justify-center">
            <Calendar size={20} aria-hidden />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm sm:text-base font-semibold text-ink">
                Kunjungan Hari Ini
              </h2>
              <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-sunken text-ink tabular-nums">
                {total}
              </span>
            </div>
            <p className="text-xs text-ink-2">
              {total > 0
                ? `${total} pasien tercatat berkunjung hari ini`
                : "Belum ada kunjungan yang dicatat hari ini"}
            </p>
          </div>
        </div>

        <Link
          href={lihatSemuaHref}
          className="text-xs font-medium text-teal-700 hover:text-teal-800 inline-flex items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded"
        >
          Lihat semua
          <ArrowRight size={14} aria-hidden />
        </Link>
      </div>

      {/* Konten Kunjungan */}
      {items.length === 0 ? (
        <div className="text-center py-6 border border-dashed border-line rounded-md bg-sunken/40">
          <p className="text-xs text-ink-2">Belum ada kunjungan tercatat hari ini.</p>
        </div>
      ) : (
        <div className="divide-y divide-line">
          {items.map((item) => (
            <div
              key={item.id}
              className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-ink tabular-nums">
                    {formatJamWib(item.createdAt)}
                  </span>
                  <JenisBadge jenis={item.jenis} />
                </div>
                <div>
                  <Link
                    href={`/bidan/pasien/${item.patientId}`}
                    className="text-sm font-semibold text-ink hover:text-teal-700"
                  >
                    {item.patient.nama}
                  </Link>
                  <span className="text-xs font-mono text-ink-2 ml-2 tabular-nums">
                    RM-{formatNomorRm(item.patient.rmSeq)}
                  </span>
                </div>
                <p className="text-xs text-ink-2 line-clamp-1">{item.ringkasan}</p>
              </div>

              <Link
                href={`/bidan/pasien/${item.patientId}/kunjungan/${item.id}`}
                className="shrink-0 p-2 text-ink-2 hover:text-teal-700 hover:bg-sunken rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
                aria-label={`Buka detail kunjungan ${item.patient.nama}`}
              >
                <ExternalLink size={16} aria-hidden />
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
