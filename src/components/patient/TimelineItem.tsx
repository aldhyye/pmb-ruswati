"use client";

import React, { useState } from "react";
import { formatTanggal } from "@/lib/format";
import { Badge } from "@/components/ui/Badge";
import { hitungImt, kategoriImt, isRisikoKek } from "@/lib/anthropometry";
import { formatStatusTd } from "@/lib/td";
import {
  HeartPulse,
  ChevronDown,
  ChevronUp,
  Baby,
  Calendar,
  AlertTriangle,
} from "lucide-react";

export interface TimelineRecordItem {
  id: string;
  jenis: "ANC" | "IMUNISASI" | "KB" | "UMUM";
  tanggal: Date | string;
  keluhan?: string | null;
  tindakan?: string | null;
  catatan?: string | null;
  anc?: {
    hpht: Date | string;
    hpl: Date | string;
    usiaKehamilanMinggu: number;
    sistolik: number;
    diastolik: number;
    beratBadanKg: number | string | { toString(): string };
    tinggiBadanCm?: number | string | null;
    lilaCm?: number | string | null;
    statusTd?: string | null;
    tinggiFundusCm?: number | string | { toString(): string } | null;
    djj?: number | null;
  } | null;
}


interface TimelineItemProps {
  record: TimelineRecordItem;
  isFirst?: boolean;
}

export function TimelineItem({ record, isFirst }: TimelineItemProps) {
  const [isOpen, setIsOpen] = useState(isFirst ?? false);

  const { anc } = record;
  const imt = anc ? hitungImt(anc.beratBadanKg, anc.tinggiBadanCm) : null;
  const kategori = imt !== null ? kategoriImt(imt) : null;
  const risikoKek = anc ? isRisikoKek(anc.lilaCm) : false;

  return (
    <div className="relative pl-7 sm:pl-8 pb-8 last:pb-2 group">
      {/* Garis Vertikal Timeline */}
      <div
        className="absolute left-3 top-3.5 bottom-0 w-px bg-line group-last:hidden"
        aria-hidden="true"
      />

      {/* Titik / Icon Node */}
      <div
        className="absolute left-0 top-1 w-6 h-6 rounded-full bg-teal-50 border border-teal-700 flex items-center justify-center text-teal-700 shrink-0"
        aria-hidden="true"
      >
        <HeartPulse size={13} />
      </div>

      {/* Kartu Konten Kunjungan */}
      <div className="bg-card border border-line rounded-lg p-4 sm:p-5 space-y-3 transition-colors">
        {/* Header Item: Tanggal & Badge Jenis Kunjungan */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Badge variant="success" icon={<HeartPulse size={12} />}>
              ANC
            </Badge>
            <span className="text-xs sm:text-sm font-semibold text-ink tabular-nums">
              {formatTanggal(record.tanggal)}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            aria-expanded={isOpen}
            className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded p-1"
          >
            <span>{isOpen ? "Tutup detail" : "Lihat detail"}</span>
            {isOpen ? <ChevronUp size={14} aria-hidden /> : <ChevronDown size={14} aria-hidden />}
          </button>
        </div>

        {/* Diagnosis Risiko KEK bila LILA < 23.5 cm */}
        {risikoKek && (
          <div className="flex items-center gap-2 p-2.5 rounded-sm border border-warning/40 bg-warning-bg text-warning text-xs font-semibold">
            <AlertTriangle size={15} className="shrink-0" aria-hidden />
            <span>Diagnosis: Risiko KEK (Lingkar Lengan Atas &lt; 23,5 cm)</span>
          </div>
        )}

        {/* Ringkasan Nilai Cepat (Quick Metrics) */}
        {anc && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div className="bg-sunken/60 rounded-sm p-2">
              <span className="text-ink-2 block">Usia Gestasi</span>
              <span className="font-semibold text-teal-700 tabular-nums">
                {anc.usiaKehamilanMinggu} minggu
              </span>
            </div>

            <div className="bg-sunken/60 rounded-sm p-2">
              <span className="text-ink-2 block">Tekanan Darah</span>
              <span className="font-semibold text-ink tabular-nums">
                {anc.sistolik}/{anc.diastolik} mmHg
              </span>
            </div>

            <div className="bg-sunken/60 rounded-sm p-2">
              <span className="text-ink-2 block">Berat Badan</span>
              <span className="font-semibold text-ink tabular-nums">
                {anc.beratBadanKg.toString()} kg
              </span>
            </div>

            <div className="bg-sunken/60 rounded-sm p-2">
              <span className="text-ink-2 block">TFU / DJJ</span>
              <span className="font-semibold text-ink tabular-nums">
                {anc.tinggiFundusCm ? `${anc.tinggiFundusCm.toString()} cm` : "—"} /{" "}
                {anc.djj ? `${anc.djj} bpm` : "—"}
              </span>
            </div>
          </div>
        )}

        {/* Detail Diperluas (Expanded Content) */}
        {isOpen && (
          <div className="pt-3 border-t border-line space-y-3 text-xs sm:text-sm">
            {anc && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-sunken rounded-sm">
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

                {/* Pengukuran Antropometri & Imunisasi Td */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3 bg-sunken rounded-sm text-xs">
                  <div>
                    <span className="text-ink-2 block">Tinggi Badan</span>
                    <span className="font-semibold text-ink tabular-nums">
                      {anc.tinggiBadanCm ? `${anc.tinggiBadanCm} cm` : "—"}
                    </span>
                  </div>

                  <div>
                    <span className="text-ink-2 block">IMT</span>
                    <span className="font-semibold text-ink tabular-nums">
                      {imt !== null ? `${imt.toString().replace(".", ",")} kg/m²` : "—"}
                    </span>
                    {kategori && (
                      <span className="text-[10px] text-ink-2 block">({kategori})</span>
                    )}
                  </div>

                  <div>
                    <span className="text-ink-2 block">LILA</span>
                    <span className="font-semibold text-ink tabular-nums">
                      {anc.lilaCm ? `${anc.lilaCm} cm` : "—"}
                    </span>
                  </div>

                  <div>
                    <span className="text-ink-2 block">Status Td</span>
                    <span className="font-semibold text-ink">
                      {formatStatusTd(anc.statusTd)}
                    </span>
                  </div>
                </div>
              </>
            )}


            {/* Keluhan, Tindakan, Catatan */}
            <div className="space-y-2">
              {record.keluhan && (
                <div>
                  <span className="font-semibold text-ink text-xs block">Keluhan Pasien:</span>
                  <p className="text-ink-2 text-xs leading-relaxed mt-0.5">
                    {record.keluhan}
                  </p>
                </div>
              )}

              {record.tindakan && (
                <div>
                  <span className="font-semibold text-ink text-xs block">Tindakan & Edukasi Bidan:</span>
                  <p className="text-ink-2 text-xs leading-relaxed mt-0.5">
                    {record.tindakan}
                  </p>
                </div>
              )}

              {record.catatan && (
                <div>
                  <span className="font-semibold text-ink text-xs block">Catatan Bidan:</span>
                  <p className="text-ink-2 text-xs leading-relaxed mt-0.5">
                    {record.catatan}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
