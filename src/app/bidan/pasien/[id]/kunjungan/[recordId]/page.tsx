import { cache } from "react";
import { notFound } from "next/navigation";
import { requireBidan } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatTanggal } from "@/lib/format";
import { formatNomorRm } from "@/lib/nomor-rm";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { BackLink } from "@/components/navigation/back-link";
import { HeartPulse, Syringe, ShieldCheck, Stethoscope, Edit3, History } from "lucide-react";
import { VisitDetailAnc } from "./_components/visit-detail-anc";
import { VisitDetailImunisasi } from "./_components/visit-detail-imunisasi";
import { VisitDetailKb } from "./_components/visit-detail-kb";
import { VisitDetailUmum } from "./_components/visit-detail-umum";
import { RiwayatPerubahanKunjungan } from "./_components/riwayat-perubahan";

interface PageProps {
  params: Promise<{ id: string; recordId: string }>;
}

const getVisitRecordById = cache(async (recordId: string) => {
  return prisma.medicalRecord.findUnique({
    where: { id: recordId },
    include: {
      patient: {
        select: {
          id: true,
          nama: true,
          rmSeq: true,
          jenisKelamin: true,
          tanggalLahir: true,
        },
      },
      anc: true,
      imunisasi: {
        include: {
          doses: true,
        },
      },
      kb: true,
      umum: true,
      obat: {
        include: {
          medicine: true,
        },
      },
      revisions: {
        include: {
          diubahOleh: {
            select: {
              email: true,
              role: true,
            },
          },
        },
        orderBy: {
          diubahPada: "desc",
        },
      },
    },
  });
});

export async function generateMetadata({ params }: PageProps) {
  await requireBidan();
  const { recordId } = await params;
  const rec = await getVisitRecordById(recordId);
  return {
    title: rec ? `Detail Kunjungan ${rec.jenis}` : "Detail Kunjungan",
  };
}

export default async function VisitDetailPage({ params }: PageProps) {
  // 1. Keamanan: wajib peran BIDAN di server
  await requireBidan();

  const { id, recordId } = await params;

  // 2. Ambil data rekam medis (dibagi bersama generateMetadata via cache())
  const record = await getVisitRecordById(recordId);

  if (!record || record.patientId !== id) {
    notFound();
  }

  const getBadgeMeta = () => {
    switch (record.jenis) {
      case "ANC":
        return { label: "ANC (Kehamilan)", icon: <HeartPulse size={12} />, variant: "success" as const };
      case "IMUNISASI":
        return { label: "Imunisasi", icon: <Syringe size={12} />, variant: "neutral" as const };
      case "KB":
        return { label: "Keluarga Berencana", icon: <ShieldCheck size={12} />, variant: "warning" as const };
      case "UMUM":
        return { label: "Pemeriksaan Umum", icon: <Stethoscope size={12} />, variant: "neutral" as const };
    }
  };

  const badgeMeta = getBadgeMeta();

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto space-y-6">
      <BackLink fallback={`/bidan/pasien/${record.patient.id}`} />

      {/* Header Detail Kunjungan */}
      <div className="bg-card border border-line rounded-xl p-5 sm:p-6 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-teal-700 bg-teal-50 px-2 py-0.5 rounded tabular-nums">
              {formatNomorRm(record.patient.rmSeq)}
            </span>
            <span className="text-xs font-medium text-ink-2">Pasien:</span>
            <span className="text-xs font-semibold text-ink">{record.patient.nama}</span>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant={badgeMeta.variant} icon={badgeMeta.icon}>
              {badgeMeta.label}
            </Badge>
            {record.revisions.length > 0 && (
              <span className="inline-flex items-center gap-1 text-2xs font-semibold text-warning bg-warning-bg border border-warning/30 px-2 py-0.5 rounded tabular-nums">
                <History size={11} aria-hidden />
                Diedit
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold text-ink leading-tight">
              Detail Rekam Medis Kunjungan
            </h1>
            <p className="text-xs text-ink-2 tabular-nums mt-0.5">
              Tanggal pemeriksaan: <strong className="text-ink">{formatTanggal(record.tanggal)}</strong>
              {record.revisions.length > 0 && (
                <span className="text-ink-2">
                  {" · "}Terakhir diedit: {formatTanggal(record.revisions[0].diubahPada)}
                </span>
              )}
            </p>
          </div>

          <Link
            href={`/bidan/pasien/${record.patient.id}/kunjungan/${record.id}/edit`}
            className="inline-flex items-center justify-center gap-1.5 min-h-11 px-3.5 text-xs font-medium rounded-md border border-line bg-white text-teal-700 hover:bg-teal-50 active:bg-teal-50 transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-offset-2 focus-visible:ring-teal-700 focus-visible:ring-offset-white"
          >
            <Edit3 size={14} className="mr-1" aria-hidden />
            <span>Edit Kunjungan</span>
          </Link>
        </div>
      </div>

      {/* Konten Spesifik Tiap Jenis Layanan */}
      {record.jenis === "ANC" && record.anc && (
        <VisitDetailAnc
          anc={record.anc}
          keluhan={record.keluhan}
          tindakan={record.tindakan}
          catatan={record.catatan}
          obat={record.obat}
        />

      )}

      {record.jenis === "IMUNISASI" && record.imunisasi && (
        <VisitDetailImunisasi
          imunisasi={record.imunisasi}
          keluhan={record.keluhan}
          catatan={record.catatan}
        />
      )}

      {record.jenis === "KB" && record.kb && (
        <VisitDetailKb
          kb={record.kb}
          keluhan={record.keluhan}
          catatan={record.catatan}
        />
      )}

      {record.jenis === "UMUM" && (
        <VisitDetailUmum
          keluhan={record.keluhan}
          tindakan={record.tindakan}
          umum={record.umum}
          obat={record.obat}
        />
      )}

      {/* Riwayat Perubahan / Revisi */}
      {record.revisions && record.revisions.length > 0 && (
        <RiwayatPerubahanKunjungan revisions={record.revisions} />
      )}
    </div>
  );
}
