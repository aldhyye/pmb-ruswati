import React from "react";
import { Pill } from "lucide-react";
import type { TimelineRecordItem } from "./types";

interface TimelineSummaryUmumProps {
  keluhan?: string | null;
  umum?: TimelineRecordItem["umum"];
  obat?: TimelineRecordItem["obat"];
  isOpen: boolean;
}

export function TimelineSummaryUmum({
  keluhan,
  umum,
  obat = [],
  isOpen,
}: TimelineSummaryUmumProps) {
  const parts: string[] = [];

  if (keluhan) {
    parts.push(keluhan);
  }

  if (umum?.diagnosis) {
    parts.push(`Dx: ${umum.diagnosis}`);
  }

  if (obat && obat.length > 0) {
    parts.push(`${obat.length} obat`);
  }

  const summaryLine = parts.length > 0 ? parts.join(" · ") : "Pemeriksaan Umum";

  return (
    <div className="space-y-3">
      <div className="p-2.5 bg-sunken/60 rounded-lg text-xs font-semibold text-ink leading-relaxed">
        {summaryLine}
      </div>

      {umum && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="bg-sunken/40 rounded p-2">
            <span className="text-ink-2 block text-[11px]">Tekanan Darah</span>
            <span className="font-semibold text-ink tabular-nums">
              {umum.sistolik && umum.diastolik ? `${umum.sistolik}/${umum.diastolik} mmHg` : "—"}
            </span>
          </div>
          <div className="bg-sunken/40 rounded p-2">
            <span className="text-ink-2 block text-[11px]">Suhu Tubuh</span>
            <span className="font-semibold text-ink tabular-nums">
              {umum.suhuC ? `${String(umum.suhuC).replace(".", ",")} °C` : "—"}
            </span>
          </div>
          <div className="bg-sunken/40 rounded p-2">
            <span className="text-ink-2 block text-[11px]">Nadi / Napas</span>
            <span className="font-semibold text-ink tabular-nums">
              {umum.nadi ? `${umum.nadi}x` : "—"} / {umum.napas ? `${umum.napas}x` : "—"}
            </span>
          </div>
          <div className="bg-sunken/40 rounded p-2">
            <span className="text-ink-2 block text-[11px]">Berat Badan</span>
            <span className="font-semibold text-ink tabular-nums">
              {umum.beratBadanKg ? `${String(umum.beratBadanKg).replace(".", ",")} kg` : "—"}
            </span>
          </div>
        </div>
      )}

      {isOpen && obat && obat.length > 0 && (
        <div className="pt-2 border-t border-line space-y-2 text-xs">
          <span className="font-semibold text-ink flex items-center gap-1.5">
            <Pill size={14} className="text-teal-700" aria-hidden />
            <span>Obat yang diberikan:</span>
          </span>
          <div className="space-y-1">
            {obat.map((m, idx) => (
              <div
                key={idx}
                className="p-2 bg-sunken rounded flex flex-wrap items-center justify-between gap-1 text-xs"
              >
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-medium text-ink">{m.namaObat}</span>
                  {(!m.medicineId || m.jumlahKeluar === 0) && (
                    <span className="text-[10px] text-ink-2 bg-card px-1.5 py-0.5 rounded border border-line">
                      tidak mengurangi stok
                    </span>
                  )}
                  {m.medicineId && m.jumlahKeluar && m.jumlahKeluar > 0 && (
                    <span className="text-[10px] text-teal-800 bg-teal-50 px-1.5 py-0.5 rounded font-medium">
                      Stok -{m.jumlahKeluar} {m.satuanStok || ""}
                    </span>
                  )}
                </div>
                <span className="text-ink-2">
                  {m.jumlah && <span className="tabular-nums mr-2 font-medium text-ink">{m.jumlah}</span>}
                  {m.aturanPakai && <span>({m.aturanPakai})</span>}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
