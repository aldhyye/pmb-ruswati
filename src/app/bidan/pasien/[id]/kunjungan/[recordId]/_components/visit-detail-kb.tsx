import React from "react";
import { formatTanggal } from "@/lib/format";
import { ShieldCheck, Activity, Calendar } from "lucide-react";

interface VisitDetailKbProps {
  kb: {
    metode: string;
    statusAkseptor?: string | null;
    sistolik?: number | null;
    diastolik?: number | null;
    beratBadanKg?: number | string | { toString(): string } | null;
    tanggalKembali?: Date | string | null;
    hphtTerakhir?: Date | string | null;
    dipastikanTidakHamil?: boolean | null;
  };
  keluhan?: string | null;
  catatan?: string | null;
}

const STATUS_LABELS: Record<string, string> = {
  BARU: "Baru",
  ULANG: "Ulang",
  GANTI_CARA: "Ganti cara",
  CABUT: "Cabut",
};

export function VisitDetailKb({ kb, keluhan, catatan }: VisitDetailKbProps) {
  const statusLabel = kb.statusAkseptor ? STATUS_LABELS[kb.statusAkseptor] || kb.statusAkseptor : "-";
  const hphtLabel = kb.hphtTerakhir ? formatTanggal(kb.hphtTerakhir) : "-";
  const dipastikanLabel = (() => {
    if (kb.dipastikanTidakHamil === true) return "Ya";
    if (kb.dipastikanTidakHamil === null || kb.dipastikanTidakHamil === undefined) {
      return "Tidak tercatat";
    }
    if (kb.statusAkseptor !== "CABUT") {
      return "Tidak tercatat";
    }
    return "Tidak";
  })();

  return (
    <div className="space-y-6">
      {/* Layanan Kontrasepsi */}
      <div className="bg-card border border-line rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
          <ShieldCheck size={16} className="text-teal-700" aria-hidden />
          <span>Informasi Pelayanan KB</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
          <div className="p-3.5 bg-sunken/60 rounded-lg">
            <span className="text-xs text-ink-2 block mb-1">Status Akseptor</span>
            <span className="font-semibold text-teal-800 text-base">{statusLabel}</span>
          </div>

          <div className="p-3.5 bg-sunken/60 rounded-lg">
            <span className="text-xs text-ink-2 block mb-1">Metode Kontrasepsi</span>
            <span className="font-semibold text-ink text-base">{kb.metode || "-"}</span>
          </div>

          <div className="p-3.5 bg-sunken/60 rounded-lg">
            <span className="text-xs text-ink-2 block mb-1">HPHT terakhir</span>
            <span className="font-semibold text-ink text-base tabular-nums">{hphtLabel}</span>
          </div>

          <div className="p-3.5 bg-sunken/60 rounded-lg">
            <span className="text-xs text-ink-2 block mb-1">Dipastikan tidak hamil</span>
            <span className="font-semibold text-ink text-base">{dipastikanLabel}</span>
          </div>
        </div>
      </div>

      {/* Tanda Vital & Fisik */}
      <div className="bg-card border border-line rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
          <Activity size={16} className="text-teal-700" aria-hidden />
          <span>Pemeriksaan Fisik</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="p-3.5 bg-sunken/40 rounded-lg">
            <span className="text-ink-2 block mb-0.5 text-xs">Tekanan Darah</span>
            <span className="font-semibold text-ink text-base tabular-nums">
              {kb.sistolik && kb.diastolik ? `${kb.sistolik}/${kb.diastolik} mmHg` : "-"}
            </span>
          </div>

          <div className="p-3.5 bg-sunken/40 rounded-lg">
            <span className="text-ink-2 block mb-0.5 text-xs">Berat Badan</span>
            <span className="font-semibold text-ink text-base tabular-nums">
              {kb.beratBadanKg ? `${String(kb.beratBadanKg).replace(".", ",")} kg` : "-"}
            </span>
          </div>
        </div>
      </div>

      {/* Kunjungan Ulang & Catatan */}
      <div className="bg-card border border-line rounded-xl p-5 space-y-4 text-xs sm:text-sm">
        <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
          <Calendar size={16} className="text-teal-700" aria-hidden />
          <span>Jadwal Kunjungan Ulang & Catatan</span>
        </h3>

        <div className="space-y-3">
          <div>
            <span className="font-semibold text-ink block text-xs">Tanggal Kembali:</span>
            <p className="text-ink mt-0.5 font-medium">
              {kb.tanggalKembali ? formatTanggal(kb.tanggalKembali) : "-"}
            </p>
          </div>
          <div>
            <span className="font-semibold text-ink block text-xs">Keluhan / Efek Samping:</span>
            <p className="text-ink-2 mt-0.5 leading-relaxed">{keluhan || "-"}</p>
          </div>
          <div>
            <span className="font-semibold text-ink block text-xs">Catatan Bidan:</span>
            <p className="text-ink-2 mt-0.5 leading-relaxed">{catatan || "-"}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
