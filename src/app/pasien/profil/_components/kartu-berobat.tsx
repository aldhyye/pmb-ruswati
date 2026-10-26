"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { formatTanggal, formatNomorRm } from "@/lib/format";
import type { Patient } from "@/generated/prisma/client";

interface KartuBerobatProps {
  patient: Patient;
}

export function KartuBerobat({ patient }: KartuBerobatProps) {
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="bg-card border border-line rounded-xl p-5 sm:p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-ink">Kartu Berobat Pasien</h2>
        <Button
          type="button"
          variant="secondary"
          onClick={handlePrint}
          className="gap-2 text-xs"
        >
          <Printer size={16} aria-hidden />
          Cetak Kartu
        </Button>
      </div>

      <p className="text-xs text-ink-2">
        Tunjukkan kartu ini saat berkunjung untuk mempercepat pencarian data rekam medis.
      </p>

      {/* Pratinjau Kartu di Layar (dan Target Print 85.6 x 54 mm) */}
      <div className="flex justify-center py-2">
        <div
          id="kartu-berobat-print"
          className="w-full max-w-[340px] aspect-[85.6/54] bg-white border border-ink/80 rounded-lg p-3.5 flex flex-col justify-between shadow-xs select-none"
        >
          {/* Kepala Kartu */}
          <div className="border-b border-ink/60 pb-1.5 flex items-start justify-between">
            <div>
              <p className="text-xs font-bold text-ink uppercase tracking-wider">
                Praktik Mandiri Bidan Ruswati
              </p>
              <p className="text-[10px] text-ink-2">
                Dukuhwaluh, Kembaran, Banyumas
              </p>
            </div>
            <span className="text-[9px] font-semibold px-1 py-0.5 border border-ink/40 rounded-xs uppercase">
              Pasien
            </span>
          </div>

          {/* Isi Kartu */}
          <div className="py-2 space-y-1">
            <div className="flex items-baseline justify-between">
              <span className="text-[10px] text-ink-2 uppercase font-medium">
                No. Rekam Medis
              </span>
              <span className="text-base font-black text-ink tracking-wider tabular-nums font-mono">
                {formatNomorRm(patient.rmSeq)}
              </span>
            </div>

            <div>
              <p className="text-xs font-bold text-ink truncate">
                {patient.nama}
              </p>
              <p className="text-[10px] text-ink-2 tabular-nums">
                Tgl Lahir: {formatTanggal(patient.tanggalLahir)}
              </p>
            </div>
          </div>

          {/* Kaki Kartu */}
          <div className="border-t border-ink/40 pt-1 text-[8px] text-ink-2 flex justify-between items-center">
            <span>Harap dibawa saat setiap berobat</span>
            <span>PMB Ruswati</span>
          </div>
        </div>
      </div>

      {/* Gaya Cetak Khusus Kartu 85,6 x 54 mm Hitam Putih */}
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #kartu-berobat-print,
          #kartu-berobat-print * {
            visibility: visible !important;
          }
          #kartu-berobat-print {
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            margin: 0 !important;
            width: 85.6mm !important;
            height: 54mm !important;
            max-width: 85.6mm !important;
            max-height: 54mm !important;
            padding: 3.5mm !important;
            border: 1.5px solid #000000 !important;
            border-radius: 2mm !important;
            background: #ffffff !important;
            color: #000000 !important;
            box-shadow: none !important;
            filter: grayscale(100%) !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            z-index: 999999 !important;
          }
        }
      `}</style>
    </div>
  );
}
