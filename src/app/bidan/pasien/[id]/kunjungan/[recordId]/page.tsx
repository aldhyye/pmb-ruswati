import Link from "next/link";
import { notFound } from "next/navigation";
import { requireBidan } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatTanggal } from "@/lib/format";
import { formatNomorRm } from "@/lib/nomor-rm";
import { Badge } from "@/components/ui/Badge";
import { ArrowLeft, HeartPulse, Syringe, ShieldCheck, Stethoscope } from "lucide-react";
import { VisitDetailAnc } from "./_components/visit-detail-anc";
import { VisitDetailImunisasi } from "./_components/visit-detail-imunisasi";
import { VisitDetailKb } from "./_components/visit-detail-kb";
import { VisitDetailUmum } from "./_components/visit-detail-umum";

interface PageProps {
  params: Promise<{ id: string; recordId: string }>;
}

export async function generateMetadata({ params }: PageProps) {
  const { recordId } = await params;
  const rec = await prisma.medicalRecord.findUnique({
    where: { id: recordId },
    select: { jenis: true },
  });
  return {
    title: rec ? `Detail Kunjungan ${rec.jenis}` : "Detail Kunjungan",
  };
}

export default async function VisitDetailPage({ params }: PageProps) {
  // 1. Keamanan: wajib peran BIDAN di server
  await requireBidan();

  const { id, recordId } = await params;

  // 2. Ambil data rekam medis
  const record = await prisma.medicalRecord.findUnique({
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
      obat: true,
    },
  });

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
      <div>
        <Link
          href={`/bidan/pasien/${record.patient.id}`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-2 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded p-1"
        >
          <ArrowLeft size={16} aria-hidden />
          <span>Kembali ke Detail Pasien</span>
        </Link>
      </div>

      {/* Header Detail Kunjungan */}
      <div className="bg-card border border-line rounded-xl p-5 sm:p-6 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded tabular-nums">
              {formatNomorRm(record.patient.rmSeq)}
            </span>
            <span className="text-xs font-medium text-ink-2">Pasien:</span>
            <span className="text-xs font-semibold text-ink">{record.patient.nama}</span>
          </div>

          <Badge variant={badgeMeta.variant} icon={badgeMeta.icon}>
            {badgeMeta.label}
          </Badge>
        </div>

        <h1 className="text-xl sm:text-2xl font-semibold text-ink">
          Detail Rekam Medis Kunjungan
        </h1>
        <p className="text-xs text-ink-2 tabular-nums">
          Tanggal pemeriksaan: <strong className="text-ink">{formatTanggal(record.tanggal)}</strong>
        </p>
      </div>

      {/* Konten Spesifik Tiap Jenis Layanan */}
      {record.jenis === "ANC" && record.anc && (
        <VisitDetailAnc
          anc={record.anc}
          keluhan={record.keluhan}
          tindakan={record.tindakan}
          catatan={record.catatan}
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
    </div>
  );
}
