import React from "react";
import { Stethoscope, Activity, Pill } from "lucide-react";

interface MedicineItem {
  id: string;
  medicineId?: string | null;
  namaObat: string;
  jumlah?: string | null;
  aturanPakai?: string | null;
  jumlahKeluar?: number | null;
  medicine?: { satuan: string } | null;
}

interface VisitDetailUmumProps {
  keluhan: string | null;
  tindakan?: string | null;
  umum?: {
    sistolik?: number | null;
    diastolik?: number | null;
    suhuC?: number | string | { toString(): string } | null;
    nadi?: number | null;
    napas?: number | null;
    beratBadanKg?: number | string | { toString(): string } | null;
    diagnosis?: string | null;
  } | null;
  obat?: MedicineItem[];
}

export function VisitDetailUmum({
  keluhan,
  tindakan,
  umum,
  obat = [],
}: VisitDetailUmumProps) {
  return (
    <div className="space-y-6">
      {/* Keluhan Utama & Diagnosis */}
      <div className="bg-card border border-line rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
          <Stethoscope size={16} className="text-teal-700" aria-hidden />
          <span>Keluhan & Diagnosis</span>
        </h3>

        <div className="space-y-3 text-xs sm:text-sm">
          <div>
            <span className="font-semibold text-ink block text-xs">Keluhan Pasien:</span>
            <p className="text-ink mt-0.5 leading-relaxed">{keluhan || "-"}</p>
          </div>
          <div>
            <span className="font-semibold text-ink block text-xs">Diagnosis:</span>
            <p className="text-ink mt-0.5 leading-relaxed font-medium">
              {umum?.diagnosis || "-"}
            </p>
          </div>
          <div>
            <span className="font-semibold text-ink block text-xs">Pelaksanaan/tindakan:</span>
            <p className="text-ink-2 mt-0.5 leading-relaxed">{tindakan || "-"}</p>
          </div>
        </div>
      </div>

      {/* Tanda Vital & Pemeriksaan Fisik */}
      <div className="bg-card border border-line rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
          <Activity size={16} className="text-teal-700" aria-hidden />
          <span>Tanda-Tanda Vital</span>
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
          <div className="p-3 bg-sunken/40 rounded-lg">
            <span className="text-ink-2 block mb-0.5 text-[11px]">Tekanan Darah</span>
            <span className="font-semibold text-ink text-sm tabular-nums">
              {umum?.sistolik && umum?.diastolik ? `${umum.sistolik}/${umum.diastolik} mmHg` : "-"}
            </span>
          </div>

          <div className="p-3 bg-sunken/40 rounded-lg">
            <span className="text-ink-2 block mb-0.5 text-[11px]">Suhu Tubuh</span>
            <span className="font-semibold text-ink text-sm tabular-nums">
              {umum?.suhuC ? `${String(umum.suhuC).replace(".", ",")} °C` : "-"}
            </span>
          </div>

          <div className="p-3 bg-sunken/40 rounded-lg">
            <span className="text-ink-2 block mb-0.5 text-[11px]">Denyut Nadi</span>
            <span className="font-semibold text-ink text-sm tabular-nums">
              {umum?.nadi ? `${umum.nadi} x/menit` : "-"}
            </span>
          </div>

          <div className="p-3 bg-sunken/40 rounded-lg">
            <span className="text-ink-2 block mb-0.5 text-[11px]">Laju Napas</span>
            <span className="font-semibold text-ink text-sm tabular-nums">
              {umum?.napas ? `${umum.napas} x/menit` : "-"}
            </span>
          </div>

          <div className="p-3 bg-sunken/40 rounded-lg col-span-2 sm:col-span-1">
            <span className="text-ink-2 block mb-0.5 text-[11px]">Berat Badan</span>
            <span className="font-semibold text-ink text-sm tabular-nums">
              {umum?.beratBadanKg ? `${String(umum.beratBadanKg).replace(".", ",")} kg` : "-"}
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
              <div key={m.id || idx} className="p-3 flex flex-wrap items-center justify-between gap-2 bg-card">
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
    </div>
  );
}
