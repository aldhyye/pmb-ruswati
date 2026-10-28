import Link from "next/link";
import { notFound } from "next/navigation";
import { requireBidan } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatNomorRm } from "@/lib/nomor-rm";
import {
  bolehAnc,
  bolehImunisasi,
  bolehKb,
  MIN_UMUR_ANC,
  MIN_UMUR_KB,
} from "@/lib/kelayakan";
import {
  ArrowLeft,
  HeartPulse,
  Syringe,
  ShieldCheck,
  Stethoscope,
  ArrowRight,
} from "lucide-react";

export const metadata = { title: "Pilih Jenis Kunjungan" };

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function PilihJenisKunjunganPage({ params }: PageProps) {
  // 1. Keamanan: wajib peran BIDAN
  await requireBidan();

  const { id } = await params;

  const patient = await prisma.patient.findUnique({
    where: { id },
    select: {
      id: true,
      nama: true,
      rmSeq: true,
      jenisKelamin: true,
      tanggalLahir: true,
      aktif: true,
    },
  });

  if (!patient || !patient.aktif) {
    notFound();
  }

  const isLaki = patient.jenisKelamin === "LAKI_LAKI";
  const eligibleAnc = bolehAnc({
    jenisKelamin: patient.jenisKelamin,
    tanggalLahir: patient.tanggalLahir,
  });
  const eligibleImunisasi = bolehImunisasi({
    tanggalLahir: patient.tanggalLahir,
  });
  const eligibleKb = bolehKb({
    jenisKelamin: patient.jenisKelamin,
    tanggalLahir: patient.tanggalLahir,
  });

  const layananList = [
    // Pasien LAKI_LAKI: opsi ANC TIDAK ditampilkan
    ...(!isLaki
      ? [
          {
            id: "anc",
            nama: "ANC (Pemeriksaan Kehamilan)",
            deskripsi:
              "Pemeriksaan kehamilan rutin, tanda vital, berat badan, TFU, DJJ, dan perhitungan HPL otomatis.",
            icon: HeartPulse,
            aktif: eligibleAnc,
            href: eligibleAnc ? `/bidan/pasien/${patient.id}/kunjungan/anc` : undefined,
            badgeLabel: eligibleAnc ? "Tersedia" : "Tidak Memenuhi Syarat",
            alasanNonaktif: !eligibleAnc
              ? `Kunjungan ANC tersedia untuk pasien perempuan usia ${MIN_UMUR_ANC} tahun ke atas. Periksa tanggal lahir bila salah.`
              : undefined,
          },
        ]
      : []),
    {
      id: "imunisasi",
      nama: "Imunisasi Bayi / Anak",
      deskripsi:
        "Pencatatan jenis vaksin, berat/tinggi badan, dan pemantauan tumbuh kembang anak.",
      icon: Syringe,
      aktif: eligibleImunisasi,
      href: eligibleImunisasi ? `/bidan/pasien/${patient.id}/kunjungan/imunisasi` : undefined,
      badgeLabel: eligibleImunisasi ? "Tersedia" : "Tidak Memenuhi Syarat",
      alasanNonaktif: !eligibleImunisasi
        ? "Modul imunisasi tersedia untuk anak sampai usia 18 bulan. Gunakan Pemeriksaan umum untuk kunjungan lain."
        : undefined,
    },
    // Pasien LAKI_LAKI: opsi KB TIDAK ditampilkan (seperti ANC)
    ...(!isLaki
      ? [
          {
            id: "kb",
            nama: "Keluarga Berencana (KB)",
            deskripsi:
              "Pelayanan kontrasepsi suntik, pil, implan, IUD, dan jadwal kunjungan ulang.",
            icon: ShieldCheck,
            aktif: eligibleKb,
            href: eligibleKb ? `/bidan/pasien/${patient.id}/kunjungan/kb` : undefined,
            badgeLabel: eligibleKb ? "Tersedia" : "Tidak Memenuhi Syarat",
            alasanNonaktif: !eligibleKb
              ? `Kunjungan KB tersedia untuk pasien perempuan usia ${MIN_UMUR_KB} tahun ke atas. Periksa tanggal lahir bila salah.`
              : undefined,
          },
        ]
      : []),
    {
      id: "umum",
      nama: "Pemeriksaan Umum",
      deskripsi:
        "Keluhan kesehatan umum, pemeriksaan tanda vital, diagnosis, dan terapi obat.",
      icon: Stethoscope,
      aktif: true,
      href: `/bidan/pasien/${patient.id}/kunjungan/umum`,
      badgeLabel: "Tersedia",
    },
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto space-y-6">
      {/* Tautan Kembali */}
      <div>
        <Link
          href={`/bidan/pasien/${patient.id}`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-2 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded p-1"
        >
          <ArrowLeft size={16} aria-hidden />
          <span>Kembali ke Detail Pasien</span>
        </Link>
      </div>

      {/* Header Halaman */}
      <div className="bg-card border border-line rounded-lg p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2 mb-1">
          <span className="text-xs font-semibold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-sm tabular-nums">
            {formatNomorRm(patient.rmSeq)}
          </span>
          <span className="text-xs font-medium text-ink-2">Pasien:</span>
          <span className="text-xs font-semibold text-ink">{patient.nama}</span>
        </div>
        <h1 className="text-xl sm:text-2xl font-semibold text-ink leading-tight">
          Pilih Jenis Kunjungan
        </h1>
        <p className="text-sm text-ink-2 mt-1">
          Pilih jenis pelayanan pemeriksaan yang akan dicatat untuk pasien ini.
        </p>
      </div>

      {/* Grid Kartu Pilihan Layanan */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {layananList.map((layanan) => {
          const Icon = layanan.icon;

          if (!layanan.aktif) {
            return (
              <div
                key={layanan.id}
                aria-disabled="true"
                className="bg-card/60 border border-line rounded-lg p-5 flex flex-col justify-between gap-4 opacity-70 cursor-not-allowed select-none"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 rounded-md bg-sunken flex items-center justify-center text-ink-2">
                      <Icon size={20} aria-hidden />
                    </div>
                    <span className="text-xs font-medium px-2 py-0.5 rounded-sm bg-sunken text-ink-2 border border-line">
                      {layanan.badgeLabel || "Segera"}
                    </span>
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-ink">
                      {layanan.nama}
                    </h2>
                    <p className="text-xs text-ink-2 mt-1 leading-relaxed">
                      {layanan.deskripsi}
                    </p>
                    {layanan.alasanNonaktif && (
                      <div
                        role="status"
                        className="mt-2.5 p-2.5 rounded-md border border-warning/40 bg-warning-bg text-warning text-xs font-medium leading-relaxed"
                      >
                        {layanan.alasanNonaktif}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          }

          return (
            <Link
              key={layanan.id}
              id={`pilih-layanan-${layanan.id}`}
              href={layanan.href!}
              className="bg-card border border-line rounded-lg p-5 flex flex-col justify-between gap-4 hover:border-teal-700 transition-colors group focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-md bg-teal-50 flex items-center justify-center text-teal-700 group-hover:bg-teal-700 group-hover:text-white transition-colors">
                    <Icon size={20} aria-hidden />
                  </div>
                  <span className="text-xs font-medium px-2 py-0.5 rounded-sm bg-success-bg text-success border border-success/30">
                    Tersedia
                  </span>
                </div>
                <div>
                  <h2 className="text-base font-semibold text-ink group-hover:text-teal-700 transition-colors">
                    {layanan.nama}
                  </h2>
                  <p className="text-xs text-ink-2 mt-1 leading-relaxed">
                    {layanan.deskripsi}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-line flex items-center justify-between text-xs font-semibold text-teal-700">
                <span>Catat Pemeriksaan</span>
                <ArrowRight
                  size={16}
                  className="group-hover:translate-x-1 transition-transform"
                  aria-hidden
                />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
