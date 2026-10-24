import React from "react";
import { formatTanggal } from "@/lib/format";
import { Calendar } from "lucide-react";
import type { TimelineRecordItem } from "./types";

interface TimelineSummaryKbProps {
  kb: NonNullable<TimelineRecordItem["kb"]>;
  isOpen: boolean;
}

const STATUS_LABELS: Record<string, string> = {
  BARU: "Baru",
  ULANG: "Ulang",
  GANTI_CARA: "Ganti cara",
  CABUT: "Cabut",
};

export function TimelineSummaryKb({ kb, isOpen }: TimelineSummaryKbProps) {
  const statusLabel = kb.statusAkseptor ? STATUS_LABELS[kb.statusAkseptor] || kb.statusAkseptor : "";
  const parts: string[] = [];

  const mainMethod = statusLabel ? `${kb.metode} (${statusLabel})` : kb.metode;
  parts.push(mainMethod);

  if (kb.tanggalKembali) {
    parts.push(`kembali ${formatTanggal(kb.tanggalKembali)}`);
  }

  const summaryLine = parts.join(" · ");

  return (
    <div className="space-y-3">
      <div className="p-2.5 bg-sunken/60 rounded-lg text-xs font-semibold text-ink leading-relaxed">
        {summaryLine}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
        <div className="bg-sunken/40 rounded p-2">
          <span className="text-ink-2 block text-[11px]">Tekanan Darah</span>
          <span className="font-semibold text-ink tabular-nums">
            {kb.sistolik && kb.diastolik ? `${kb.sistolik}/${kb.diastolik} mmHg` : "—"}
          </span>
        </div>
        <div className="bg-sunken/40 rounded p-2">
          <span className="text-ink-2 block text-[11px]">Berat Badan</span>
          <span className="font-semibold text-ink tabular-nums">
            {kb.beratBadanKg ? `${String(kb.beratBadanKg).replace(".", ",")} kg` : "—"}
          </span>
        </div>
        <div className="bg-sunken/40 rounded p-2 col-span-2 sm:col-span-1">
          <span className="text-ink-2 block text-[11px]">Status Akseptor</span>
          <span className="font-semibold text-teal-700">{statusLabel || "—"}</span>
        </div>
      </div>

      {isOpen && kb.tanggalKembali && (
        <div className="pt-2 border-t border-line text-xs">
          <div className="flex items-center gap-2 p-2 bg-teal-50 border border-teal-200 rounded text-teal-800">
            <Calendar size={14} aria-hidden />
            <span>
              Jadwal kunjungan ulang: <strong>{formatTanggal(kb.tanggalKembali)}</strong>
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
