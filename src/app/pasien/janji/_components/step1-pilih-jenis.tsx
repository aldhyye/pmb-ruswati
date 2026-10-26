import React from "react";
import { Baby, ShieldCheck, HeartPulse, Stethoscope, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { bolehAnc, bolehImunisasi, bolehKb } from "@/lib/kelayakan";
import type { JenisJanji } from "@/lib/validation/janji";

interface Step1PilihJenisProps {
  patient: {
    id: string;
    nama: string;
    jenisKelamin: string;
    tanggalLahir: Date | string;
  };
  selectedJenis: JenisJanji | null;
  onSelectJenis: (jenis: JenisJanji) => void;
  onLanjut: () => void;
}

interface KartuOpsi {
  id: JenisJanji;
  nama: string;
  deskripsi: string;
  icon: React.ElementType;
  tampil: boolean;
  layak: boolean;
  alasanTidakLayak?: string;
}

export function Step1PilihJenis({
  patient,
  selectedJenis,
  onSelectJenis,
  onLanjut,
}: Step1PilihJenisProps) {
  const isLaki = patient.jenisKelamin === "LAKI_LAKI";
  const ancEligible = bolehAnc(patient);
  const kbEligible = bolehKb(patient);
  const imunisasiEligible = bolehImunisasi(patient);

  const daftarOpsi: KartuOpsi[] = [
    {
      id: "ANC",
      nama: "Pemeriksaan Kehamilan (ANC)",
      deskripsi: "Pemeriksaan berkala kesehatan ibu hamil dan janin",
      icon: Baby,
      tampil: !isLaki,
      layak: ancEligible,
      alasanTidakLayak: "Hanya untuk wanita usia minimal 10 tahun.",
    },
    {
      id: "IMUNISASI",
      nama: "Imunisasi Anak",
      deskripsi: "Vaksinasi rutin untuk bayi dan balita",
      icon: ShieldCheck,
      tampil: true,
      layak: imunisasiEligible,
      alasanTidakLayak: "Hanya untuk bayi/anak usia sampai 18 bulan.",
    },
    {
      id: "KB",
      nama: "Keluarga Berencana (KB)",
      deskripsi: "Pelayanan suntik, pil, dan konsultasi kontrasepsi",
      icon: HeartPulse,
      tampil: !isLaki,
      layak: kbEligible,
      alasanTidakLayak: "Hanya untuk wanita usia subur (minimal 15 tahun).",
    },
    {
      id: "UMUM",
      nama: "Pemeriksaan Umum",
      deskripsi: "Pemeriksaan keluhan kesehatan umum dan pengobatan",
      icon: Stethoscope,
      tampil: true,
      layak: true,
    },
  ];

  const opsiTampil = daftarOpsi.filter((o) => o.tampil);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-base font-semibold text-ink">
          Langkah 1: Pemeriksaan apa?
        </h2>
        <p className="text-xs text-ink-2 mt-0.5">
          Pilih jenis pelayanan kesehatan yang Anda perlukan untuk {patient.nama}.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {opsiTampil.map((item) => {
          const Icon = item.icon;
          const isSelected = selectedJenis === item.id;
          const isDisabled = !item.layak;

          return (
            <button
              key={item.id}
              type="button"
              disabled={isDisabled}
              onClick={() => onSelectJenis(item.id)}
              className={`p-4 rounded-xl border text-left transition-all min-h-20 flex items-start gap-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 cursor-pointer ${
                isDisabled
                  ? "bg-sunken border-line/50 text-ink-2/60 cursor-not-allowed opacity-75"
                  : isSelected
                  ? "bg-teal-50 border-teal-700 ring-2 ring-teal-700 text-teal-900"
                  : "bg-card border-line text-ink hover:border-teal-700/60 hover:bg-teal-50/20"
              }`}
            >
              <div
                className={`p-2 rounded-lg shrink-0 mt-0.5 ${
                  isDisabled
                    ? "bg-line/40 text-ink-2"
                    : isSelected
                    ? "bg-teal-700 text-white"
                    : "bg-teal-50 text-teal-700"
                }`}
              >
                <Icon size={20} aria-hidden />
              </div>
              <div className="space-y-0.5 flex-1">
                <span className="text-sm font-semibold block">{item.nama}</span>
                <span className="text-xs text-ink-2 block leading-relaxed">
                  {item.deskripsi}
                </span>
                {isDisabled && item.alasanTidakLayak && (
                  <span className="text-[11px] font-medium text-warning mt-1 block">
                    {item.alasanTidakLayak}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      <div className="pt-2">
        <Button
          type="button"
          variant="primary"
          disabled={!selectedJenis}
          onClick={onLanjut}
          className="w-full sm:w-auto min-h-12 px-6"
        >
          <span>Lanjut ke Pilih Tanggal</span>
          <ArrowRight size={16} aria-hidden className="ml-1" />
        </Button>
      </div>
    </div>
  );
}
