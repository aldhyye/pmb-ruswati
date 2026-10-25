import React from "react";
import Link from "next/link";
import { AlertTriangle, ExternalLink } from "lucide-react";
import { formatNomorRm } from "@/lib/nomor-rm";

interface DuplicateWarningData {
  id: string;
  nama: string;
  rmSeq: number;
  aktif?: boolean;
}

interface DuplicatePatientAlertProps {
  duplicateWarning: DuplicateWarningData;
  konfirmasiDuplikat: boolean;
  onKonfirmasiChange: (checked: boolean) => void;
}

export function DuplicatePatientAlert({
  duplicateWarning,
  konfirmasiDuplikat,
  onKonfirmasiChange,
}: DuplicatePatientAlertProps) {
  const isNonaktif = duplicateWarning.aktif === false;

  return (
    <div
      role="alert"
      className="p-4 rounded-sm border border-warning/40 bg-warning-bg space-y-3"
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle size={20} className="text-warning shrink-0 mt-0.5" aria-hidden />
        <div className="space-y-1 text-sm text-ink">
          <p className="font-semibold text-warning">
            {isNonaktif
              ? "Pasien pernah terdaftar dan saat ini nonaktif"
              : "Pasien dengan data serupa sudah terdaftar"}
          </p>
          <p className="text-xs text-ink-2">
            {isNonaktif
              ? "Ditemukan pasien dengan nama dan tanggal lahir yang sama yang saat ini nonaktif. Disarankan untuk mengaktifkan kembali data pasien ini alih-alih membuat entri baru: "
              : "Ditemukan pasien dengan nama dan tanggal lahir yang sama: "}
            <span className="font-semibold text-ink">
              {duplicateWarning.nama}
            </span>{" "}
            (No. RM:{" "}
            <span className="font-semibold text-teal-700">
              {formatNomorRm(duplicateWarning.rmSeq)}
            </span>
            ).
          </p>
          <div>
            <Link
              href={`/bidan/pasien/${duplicateWarning.id}`}
              target="_blank"
              className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800 underline underline-offset-2"
            >
              <span>{isNonaktif ? "Buka profil pasien untuk mengaktifkan kembali" : "Buka data pasien tersebut"}</span>
              <ExternalLink size={12} aria-hidden />
            </Link>
          </div>
        </div>
      </div>

      <div className="pt-2 border-t border-warning/20">
        <label className="flex items-start gap-2.5 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={konfirmasiDuplikat}
            onChange={(e) => onKonfirmasiChange(e.target.checked)}
            className="mt-0.5 w-4 h-4 rounded text-teal-700 border-line focus:ring-teal-700"
          />
          <span className="text-xs font-medium text-ink leading-tight">
            Saya mengonfirmasi bahwa ini adalah pasien yang berbeda dan tetap ingin melanjutkan pendaftaran.
          </span>
        </label>
      </div>
    </div>
  );
}
