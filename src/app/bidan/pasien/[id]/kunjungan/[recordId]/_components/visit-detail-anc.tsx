import React from "react";
import { formatTanggal } from "@/lib/format";
import { hitungImt, kategoriImt, isRisikoKek } from "@/lib/anthropometry";
import { formatStatusTd } from "@/lib/td";
import { Calendar, Baby, AlertTriangle, HeartPulse, Pill } from "lucide-react";

interface MedicineItem {
  id: string;
  medicineId?: string | null;
  namaObat: string;
  jumlah?: string | null;
  aturanPakai?: string | null;
  jumlahKeluar?: number | null;
  medicine?: { satuan: string } | null;
}

interface VisitDetailAncProps {
  anc: {
    hpht: Date | string;
    hpl: Date | string;
    usiaKehamilanMinggu: number;
    sistolik: number;
    diastolik: number;
    beratBadanKg: number | string | { toString(): string };
    tinggiBadanCm?: number | string | { toString(): string } | null;
    lilaCm?: number | string | { toString(): string } | null;
    statusTd?: string | null;
    tinggiFundusCm?: number | string | { toString(): string } | null;
    djj?: number | null;
  };
  keluhan?: string | null;
  tindakan?: string | null;
  catatan?: string | null;
  obat?: MedicineItem[];
}

export function VisitDetailAnc({
  anc,
  keluhan,
  tindakan,
  catatan,
  obat = [],
}: VisitDetailAncProps) {
  const imt = hitungImt(anc.beratBadanKg, anc.tinggiBadanCm);
  const kategori = imt !== null ? kategoriImt(imt) : null;
  const risikoKek = isRisikoKek(anc.lilaCm);

  return (
    <div className="space-y-6">
      {risikoKek && (
        <div className="flex items-center gap-2.5 p-3.5 rounded-xl border border-warning/40 bg-warning-bg text-warning text-xs sm:text-sm font-semibold">
          <AlertTriangle size={18} className="shrink-0" aria-hidden />
          <span>Diagnosis: Risiko KEK (Lingkar Lengan Atas &lt; 23,5 cm)</span>
        </div>
      )}

      {/* Tanggal Penting Kehamilan */}
      <div className="bg-card border border-line rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
          <HeartPulse size={16} className="text-teal-700" aria-hidden />
          <span>Informasi Kehamilan</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs sm:text-sm">
          <div className="p-3 bg-sunken/60 rounded-lg">
            <span className="text-xs text-ink-2 block mb-1">Usia Kehamilan</span>
            <span className="font-semibold text-teal-700 text-base tabular-nums">
              {anc.usiaKehamilanMinggu} minggu
            </span>
          </div>

          <div className="p-3 bg-sunken/60 rounded-lg flex items-center gap-2.5">
            <Calendar size={18} className="text-teal-700 shrink-0" aria-hidden />
            <div>
              <span className="text-xs text-ink-2 block">Hari Perkiraan Lahir (HPL)</span>
              <span className="font-semibold text-ink tabular-nums">
                {formatTanggal(anc.hpl)}
              </span>
            </div>
          </div>

          <div className="p-3 bg-sunken/60 rounded-lg flex items-center gap-2.5">
            <Baby size={18} className="text-teal-700 shrink-0" aria-hidden />
            <div>
              <span className="text-xs text-ink-2 block">Hari Pertama Haid Terakhir</span>
              <span className="font-semibold text-ink tabular-nums">
                {formatTanggal(anc.hpht)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Pemeriksaan Fisik & Antropometri */}
      <div className="bg-card border border-line rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-semibold text-ink">Pengukuran Fisik & Tanda Vital</h3>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div className="p-3 bg-sunken/40 rounded-lg">
            <span className="text-ink-2 block mb-0.5">Tekanan Darah</span>
            <span className="font-semibold text-ink text-sm tabular-nums">
              {anc.sistolik}/{anc.diastolik} mmHg
            </span>
          </div>

          <div className="p-3 bg-sunken/40 rounded-lg">
            <span className="text-ink-2 block mb-0.5">Berat Badan</span>
            <span className="font-semibold text-ink text-sm tabular-nums">
              {String(anc.beratBadanKg).replace(".", ",")} kg
            </span>
          </div>

          <div className="p-3 bg-sunken/40 rounded-lg">
            <span className="text-ink-2 block mb-0.5">Tinggi Badan</span>
            <span className="font-semibold text-ink text-sm tabular-nums">
              {anc.tinggiBadanCm ? `${anc.tinggiBadanCm} cm` : "-"}
            </span>
          </div>

          <div className="p-3 bg-sunken/40 rounded-lg">
            <span className="text-ink-2 block mb-0.5">IMT</span>
            <span className="font-semibold text-ink text-sm tabular-nums">
              {imt !== null ? `${String(imt).replace(".", ",")} kg/m²` : "-"}
            </span>
            {kategori && <span className="text-[10px] text-ink-2 block mt-0.5">({kategori})</span>}
          </div>

          <div className="p-3 bg-sunken/40 rounded-lg">
            <span className="text-ink-2 block mb-0.5">LILA</span>
            <span className="font-semibold text-ink text-sm tabular-nums">
              {anc.lilaCm ? `${anc.lilaCm} cm` : "-"}
            </span>
          </div>

          <div className="p-3 bg-sunken/40 rounded-lg">
            <span className="text-ink-2 block mb-0.5">Status Td</span>
            <span className="font-semibold text-ink text-sm">
              {formatStatusTd(anc.statusTd)}
            </span>
          </div>

          <div className="p-3 bg-sunken/40 rounded-lg">
            <span className="text-ink-2 block mb-0.5">Tinggi Fundus Uteri (TFU)</span>
            <span className="font-semibold text-ink text-sm tabular-nums">
              {anc.tinggiFundusCm ? `${String(anc.tinggiFundusCm).replace(".", ",")} cm` : "-"}
            </span>
          </div>

          <div className="p-3 bg-sunken/40 rounded-lg">
            <span className="text-ink-2 block mb-0.5">Denyut Jantung Janin (DJJ)</span>
            <span className="font-semibold text-ink text-sm tabular-nums">
              {anc.djj ? `${anc.djj} bpm` : "-"}
            </span>
          </div>
        </div>
      </div>

      {/* Obat yang Diberikan */}
      <div className="bg-card border border-line rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
          <Pill size={16} className="text-teal-700" aria-hidden />
          <span>Obat yang Diberikan</span>
        </h3>

        {obat.length === 0 ? (
          <p className="text-xs text-ink-2">Tidak ada obat yang diberikan pada kunjungan ini.</p>
        ) : (
          <div className="divide-y divide-line border border-line rounded-lg overflow-hidden text-xs">
            {obat.map((m, idx) => (
              <div
                key={m.id || idx}
                className="p-3 flex flex-wrap items-center justify-between gap-2 bg-card"
              >
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-ink">{m.namaObat}</span>
                    {(!m.medicineId || m.jumlahKeluar === 0) && (
                      <span className="text-[10px] text-ink-2 bg-sunken px-1.5 py-0.5 rounded border border-line font-normal">
                        tidak mengurangi stok
                      </span>
                    )}
                    {m.medicineId && m.jumlahKeluar && m.jumlahKeluar > 0 && (
                      <span className="text-[11px] text-teal-800 font-medium bg-teal-50 px-1.5 py-0.5 rounded">
                        Stok -{m.jumlahKeluar} {m.medicine?.satuan || ""}
                      </span>
                    )}
                  </div>
                  {m.aturanPakai && (
                    <span className="text-ink-2 text-[11px] block mt-0.5">
                      Aturan: {m.aturanPakai}
                    </span>
                  )}
                </div>
                {m.jumlah && (
                  <span className="text-teal-800 font-medium bg-teal-50 px-2.5 py-1 rounded tabular-nums">
                    {m.jumlah}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Catatan, Keluhan, Tindakan */}
      <div className="bg-card border border-line rounded-xl p-5 space-y-4 text-xs sm:text-sm">
        <h3 className="text-sm font-semibold text-ink">Catatan Pelayanan Bidan</h3>

        <div className="space-y-3">
          <div>
            <span className="font-semibold text-ink block text-xs">Keluhan Pasien:</span>
            <p className="text-ink-2 mt-0.5 leading-relaxed">{keluhan || "-"}</p>
          </div>
          <div>
            <span className="font-semibold text-ink block text-xs">Tindakan / Konseling:</span>
            <p className="text-ink-2 mt-0.5 leading-relaxed">{tindakan || "-"}</p>
          </div>
          <div>
            <span className="font-semibold text-ink block text-xs">Catatan Tambahan:</span>
            <p className="text-ink-2 mt-0.5 leading-relaxed">{catatan || "-"}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
