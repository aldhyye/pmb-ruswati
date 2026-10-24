import React from "react";
import { formatTanggal } from "@/lib/format";
import { Calendar } from "lucide-react";
import type { TimelineRecordItem } from "./types";

interface TimelineSummaryImunisasiProps {
  imunisasi: NonNullable<TimelineRecordItem["imunisasi"]>;
  isOpen: boolean;
}

function formatDec(val?: number | string | null): string {
  if (val === undefined || val === null || val === "") return "—";
  return String(val).replace(".", ",");
}

export function TimelineSummaryImunisasi({ imunisasi, isOpen }: TimelineSummaryImunisasiProps) {
  const parts: string[] = [];

  const vaccineList = imunisasi.doses.map((d) =>
    d.dosisKe ? `${d.jenisVaksin} ${d.dosisKe}` : d.jenisVaksin,
  );

  if (vaccineList.length > 0) {
    parts.push(vaccineList.join(", "));
  } else {
    parts.push("Penimbangan");
  }

  if (imunisasi.beratBadanKg) {
    parts.push(`BB ${formatDec(imunisasi.beratBadanKg)} kg`);
  }
  if (imunisasi.tinggiBadanCm) {
    parts.push(`PB ${formatDec(imunisasi.tinggiBadanCm)} cm`);
  }
  if (imunisasi.lingkarKepalaCm) {
    parts.push(`LK ${formatDec(imunisasi.lingkarKepalaCm)} cm`);
  }

  const summaryLine = parts.join(" · ");

  return (
    <div className="space-y-3">
      <div className="p-2.5 bg-sunken/60 rounded-lg text-xs font-semibold text-ink leading-relaxed">
        {summaryLine}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        <div className="bg-sunken/40 rounded p-2">
          <span className="text-ink-2 block text-[11px]">Berat Badan</span>
          <span className="font-semibold text-ink tabular-nums">
            {imunisasi.beratBadanKg ? `${formatDec(imunisasi.beratBadanKg)} kg` : "—"}
          </span>
        </div>
        <div className="bg-sunken/40 rounded p-2">
          <span className="text-ink-2 block text-[11px]">Panjang/Tinggi</span>
          <span className="font-semibold text-ink tabular-nums">
            {imunisasi.tinggiBadanCm ? `${formatDec(imunisasi.tinggiBadanCm)} cm` : "—"}
          </span>
        </div>
        <div className="bg-sunken/40 rounded p-2">
          <span className="text-ink-2 block text-[11px]">Lingkar Kepala</span>
          <span className="font-semibold text-ink tabular-nums">
            {imunisasi.lingkarKepalaCm ? `${formatDec(imunisasi.lingkarKepalaCm)} cm` : "—"}
          </span>
        </div>
        <div className="bg-sunken/40 rounded p-2">
          <span className="text-ink-2 block text-[11px]">Jumlah Vaksin</span>
          <span className="font-semibold text-teal-700 tabular-nums">
            {imunisasi.doses.length} vaksin
          </span>
        </div>
      </div>

      {isOpen && imunisasi.tanggalBerikutnya && (
        <div className="pt-2 border-t border-line text-xs">
          <div className="flex items-center gap-2 p-2 bg-teal-50 border border-teal-200 rounded text-teal-800">
            <Calendar size={14} aria-hidden />
            <span>
              Jadwal imunisasi berikutnya: <strong>{formatTanggal(imunisasi.tanggalBerikutnya)}</strong>
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
