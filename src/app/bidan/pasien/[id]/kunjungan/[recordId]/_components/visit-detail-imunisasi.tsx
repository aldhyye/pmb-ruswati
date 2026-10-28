import React from "react";
import { formatTanggal } from "@/lib/format";
import { Syringe, Activity, Calendar } from "lucide-react";

interface DoseItem {
  id: string;
  jenisVaksin: string;
  dosisKe?: number | null;
}

interface VisitDetailImunisasiProps {
  imunisasi: {
    beratBadanKg?: number | string | { toString(): string } | null;
    tinggiBadanCm?: number | string | { toString(): string } | null;
    lingkarKepalaCm?: number | string | { toString(): string } | null;
    tanggalBerikutnya?: Date | string | null;
    doses: DoseItem[];
  };
  keluhan?: string | null;
  catatan?: string | null;
}

function formatDec(val?: number | string | { toString(): string } | null): string {
  if (val === undefined || val === null || val === "") return "-";
  return String(val).replace(".", ",");
}

export function VisitDetailImunisasi({
  imunisasi,
  keluhan,
  catatan,
}: VisitDetailImunisasiProps) {
  return (
    <div className="space-y-6">
      {/* Vaksin yang Diberikan */}
      <div className="bg-card border border-line rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
          <Syringe size={16} className="text-teal-700" aria-hidden />
          <span>Vaksin yang Diberikan</span>
        </h3>

        {imunisasi.doses.length === 0 ? (
          <div className="p-3 bg-sunken/40 rounded-lg text-xs text-ink-2">
            Kunjungan ini hanya untuk pemantauan tumbuh kembang (tanpa pemberian vaksin).
          </div>
        ) : (
          <div className="divide-y divide-line border border-line rounded-lg overflow-hidden text-xs">
            {imunisasi.doses.map((dose, index) => (
              <div
                key={dose.id || index}
                className="p-3 flex items-center justify-between bg-card"
              >
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-teal-50 text-teal-700 flex items-center justify-center font-semibold text-xs tabular-nums">
                    {index + 1}
                  </span>
                  <span className="font-semibold text-ink">{dose.jenisVaksin}</span>
                </div>
                <span className="text-teal-800 font-medium bg-teal-50 px-2 py-0.5 rounded">
                  {dose.dosisKe ? `Dosis ke-${dose.dosisKe}` : "Dosis tunggal / -"}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pengukuran Tumbuh Kembang */}
      <div className="bg-card border border-line rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
          <Activity size={16} className="text-teal-700" aria-hidden />
          <span>Pengukuran Tumbuh Kembang</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="p-3.5 bg-sunken/40 rounded-lg">
            <span className="text-ink-2 block mb-0.5 text-xs">Berat Badan</span>
            <span className="font-semibold text-ink text-base tabular-nums">
              {imunisasi.beratBadanKg ? `${formatDec(imunisasi.beratBadanKg)} kg` : "-"}
            </span>
          </div>

          <div className="p-3.5 bg-sunken/40 rounded-lg">
            <span className="text-ink-2 block mb-0.5 text-xs">Panjang / Tinggi Badan</span>
            <span className="font-semibold text-ink text-base tabular-nums">
              {imunisasi.tinggiBadanCm ? `${formatDec(imunisasi.tinggiBadanCm)} cm` : "-"}
            </span>
          </div>

          <div className="p-3.5 bg-sunken/40 rounded-lg">
            <span className="text-ink-2 block mb-0.5 text-xs">Lingkar Kepala</span>
            <span className="font-semibold text-ink text-base tabular-nums">
              {imunisasi.lingkarKepalaCm ? `${formatDec(imunisasi.lingkarKepalaCm)} cm` : "-"}
            </span>
          </div>
        </div>
      </div>

      {/* Jadwal Berikutnya & Catatan */}
      <div className="bg-card border border-line rounded-xl p-5 space-y-4 text-xs sm:text-sm">
        <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
          <Calendar size={16} className="text-teal-700" aria-hidden />
          <span>Jadwal Berikutnya & Catatan</span>
        </h3>

        <div className="space-y-3">
          <div>
            <span className="font-semibold text-ink block text-xs">Jadwal Imunisasi Berikutnya:</span>
            <p className="text-ink mt-0.5">
              {imunisasi.tanggalBerikutnya ? formatTanggal(imunisasi.tanggalBerikutnya) : "-"}
            </p>
          </div>
          <div>
            <span className="font-semibold text-ink block text-xs">Keluhan Anak / Ibu:</span>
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
