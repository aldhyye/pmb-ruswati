import React from "react";
import { formatTanggal } from "@/lib/format";
import { hitungImt, kategoriImt, isRisikoKek } from "@/lib/anthropometry";
import { formatStatusTd } from "@/lib/td";
import { Calendar, Baby, AlertTriangle, Pill } from "lucide-react";
import type { TimelineRecordItem } from "./types";

interface TimelineSummaryAncProps {
  anc: NonNullable<TimelineRecordItem["anc"]>;
  obat?: TimelineRecordItem["obat"];
  isOpen: boolean;
}

export function TimelineSummaryAnc({ anc, obat = [], isOpen }: TimelineSummaryAncProps) {
  const imt = hitungImt(anc.beratBadanKg, anc.tinggiBadanCm);
  const kategori = imt !== null ? kategoriImt(imt) : null;
  const risikoKek = isRisikoKek(anc.lilaCm);

  return (
    <div className="space-y-3">
      {risikoKek && (
        <div className="flex items-center gap-2 p-2.5 rounded-sm border border-warning/40 bg-warning-bg text-warning text-xs font-semibold">
          <AlertTriangle size={15} className="shrink-0" aria-hidden />
          <span>Diagnosis: Risiko KEK (Lingkar Lengan Atas &lt; 23,5 cm)</span>
        </div>
      )}

      {/* Ringkasan Nilai Cepat */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        <div className="bg-sunken/60 rounded p-2">
          <span className="text-ink-2 block text-[11px]">Usia Gestasi</span>
          <span className="font-semibold text-teal-700 tabular-nums">
            {anc.usiaKehamilanMinggu} minggu
          </span>
        </div>
        <div className="bg-sunken/60 rounded p-2">
          <span className="text-ink-2 block text-[11px]">Tekanan Darah</span>
          <span className="font-semibold text-ink tabular-nums">
            {anc.sistolik}/{anc.diastolik} mmHg
          </span>
        </div>
        <div className="bg-sunken/60 rounded p-2">
          <span className="text-ink-2 block text-[11px]">Berat Badan</span>
          <span className="font-semibold text-ink tabular-nums">
            {String(anc.beratBadanKg).replace(".", ",")} kg
          </span>
        </div>
        <div className="bg-sunken/60 rounded p-2">
          <span className="text-ink-2 block text-[11px]">TFU / DJJ</span>
          <span className="font-semibold text-ink tabular-nums">
            {anc.tinggiFundusCm ? `${String(anc.tinggiFundusCm).replace(".", ",")} cm` : "—"} /{" "}
            {anc.djj ? `${anc.djj} bpm` : "—"}
          </span>
        </div>
      </div>

      {isOpen && (
        <div className="pt-3 border-t border-line space-y-3 text-xs sm:text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-sunken rounded">
            <div className="flex items-center gap-2">
              <Calendar size={15} className="text-teal-700 shrink-0" aria-hidden />
              <div>
                <span className="text-ink-2 text-xs block">Hari Perkiraan Lahir (HPL)</span>
                <span className="font-semibold text-ink tabular-nums">
                  {formatTanggal(anc.hpl)}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Baby size={15} className="text-teal-700 shrink-0" aria-hidden />
              <div>
                <span className="text-ink-2 text-xs block">Hari Pertama Haid Terakhir (HPHT)</span>
                <span className="font-semibold text-ink tabular-nums">
                  {formatTanggal(anc.hpht)}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3 bg-sunken rounded text-xs">
            <div>
              <span className="text-ink-2 block">Tinggi Badan</span>
              <span className="font-semibold text-ink tabular-nums">
                {anc.tinggiBadanCm ? `${anc.tinggiBadanCm} cm` : "—"}
              </span>
            </div>
            <div>
              <span className="text-ink-2 block">IMT</span>
              <span className="font-semibold text-ink tabular-nums">
                {imt !== null ? `${String(imt).replace(".", ",")} kg/m²` : "—"}
              </span>
              {kategori && <span className="text-[10px] text-ink-2 block">({kategori})</span>}
            </div>
            <div>
              <span className="text-ink-2 block">LILA</span>
              <span className="font-semibold text-ink tabular-nums">
                {anc.lilaCm ? `${anc.lilaCm} cm` : "—"}
              </span>
            </div>
            <div>
              <span className="text-ink-2 block">Status Td</span>
              <span className="font-semibold text-ink">{formatStatusTd(anc.statusTd)}</span>
            </div>
          </div>

          {/* Rincian obat yang diberikan jika ada */}
          {obat && obat.length > 0 && (
            <div className="pt-2 border-t border-line space-y-2 text-xs">
              <span className="font-semibold text-ink flex items-center gap-1.5">
                <Pill size={14} className="text-teal-700" aria-hidden />
                <span>Obat yang diberikan ({obat.length} obat):</span>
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
                      {m.jumlah && (
                        <span className="tabular-nums mr-2 font-medium text-ink">
                          {m.jumlah}
                        </span>
                      )}
                      {m.aturanPakai && <span>({m.aturanPakai})</span>}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
