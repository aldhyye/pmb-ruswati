import React from "react";
import type { KartuStokResult } from "@/lib/kartu-stok";
import { AlertTriangle, ArrowDownLeft, ArrowUpRight, Scale } from "lucide-react";

interface KartuStokSummaryCardProps {
  summary: KartuStokResult;
  satuan: string;
  isInconsistent: boolean;
  stokTercatat: number;
}

export function KartuStokSummaryCard({
  summary,
  satuan,
  isInconsistent,
  stokTercatat,
}: KartuStokSummaryCardProps) {
  return (
    <div className="space-y-3">
      {/* Peringatan Integritas bila Saldo Akhir != Stok Tercatat */}
      {isInconsistent && (
        <div
          role="alert"
          className="p-3.5 rounded-lg border border-warning/40 bg-warning-bg flex items-start gap-3"
        >
          <AlertTriangle size={18} className="text-warning shrink-0 mt-0.5" aria-hidden />
          <div className="text-xs text-ink space-y-0.5">
            <p className="font-semibold text-warning">
              Saldo kartu stok tidak sama dengan stok tercatat. Periksa koreksi stok.
            </p>
            <p className="text-ink-2">
              Saldo akhir kartu stok ({summary.saldoAkhir} {satuan}) berbeda dengan stok fisik tercatat saat ini ({stokTercatat} {satuan}).
            </p>
          </div>
        </div>
      )}

      {/* Grid 4 Metrik Ringkasan Periode */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-card border border-line rounded-lg p-3.5 space-y-1">
          <p className="text-xs text-ink-2 font-medium">Saldo Awal</p>
          <p className="text-lg sm:text-xl font-semibold text-ink tabular-nums">
            {summary.saldoAwal}{" "}
            <span className="text-xs font-normal text-ink-2">{satuan}</span>
          </p>
          <p className="text-xs text-ink-2">Sebelum awal periode</p>
        </div>

        <div className="bg-card border border-line rounded-lg p-3.5 space-y-1">
          <div className="flex items-center justify-between">
            <p className="text-xs text-ink-2 font-medium">Total Masuk</p>
            <ArrowDownLeft size={14} className="text-success" aria-hidden />
          </div>
          <p className="text-lg sm:text-xl font-semibold text-success tabular-nums">
            +{summary.totalMasuk}{" "}
            <span className="text-xs font-normal text-ink-2">{satuan}</span>
          </p>
          <p className="text-xs text-ink-2">Dalam periode terpilih</p>
        </div>

        <div className="bg-card border border-line rounded-lg p-3.5 space-y-1">
          <div className="flex items-center justify-between">
            <p className="text-xs text-ink-2 font-medium">Total Keluar</p>
            <ArrowUpRight size={14} className="text-danger" aria-hidden />
          </div>
          <p className="text-lg sm:text-xl font-semibold text-danger tabular-nums">
            -{summary.totalKeluar}{" "}
            <span className="text-xs font-normal text-ink-2">{satuan}</span>
          </p>
          <p className="text-xs text-ink-2">Dalam periode terpilih</p>
        </div>

        <div className="bg-card border border-line rounded-lg p-3.5 space-y-1">
          <div className="flex items-center justify-between">
            <p className="text-xs text-ink-2 font-medium">Saldo Akhir</p>
            <Scale size={14} className="text-teal-700" aria-hidden />
          </div>
          <p className="text-lg sm:text-xl font-semibold text-teal-700 tabular-nums">
            {summary.saldoAkhir}{" "}
            <span className="text-xs font-normal text-ink-2">{satuan}</span>
          </p>
          <p className="text-xs text-ink-2">Pada akhir periode</p>
        </div>
      </div>
    </div>
  );
}
