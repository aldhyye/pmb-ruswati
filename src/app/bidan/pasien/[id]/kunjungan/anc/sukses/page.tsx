import Link from "next/link";
import { notFound } from "next/navigation";
import { requireBidan } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatRm, formatTanggal } from "@/lib/format";
import { CheckCircle2, ArrowRight, Calendar, Baby, Activity } from "lucide-react";
import { Button } from "@/components/ui/Button";

export const metadata = { title: "Kunjungan ANC Berhasil Disimpan" };

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ recordId?: string }>;
}

export default async function AncSuccessPage({
  params,
  searchParams,
}: PageProps) {
  // 1. Keamanan: wajib peran BIDAN
  await requireBidan();

  const { id } = await params;
  const { recordId } = await searchParams;

  if (!recordId) {
    notFound();
  }

  const record = await prisma.medicalRecord.findUnique({
    where: { id: recordId },
    include: {
      patient: {
        select: {
          id: true,
          nama: true,
          rmSeq: true,
        },
      },
      anc: true,
    },
  });

  if (!record || record.patientId !== id || !record.anc) {
    notFound();
  }

  const { anc, patient } = record;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-lg mx-auto min-h-[70vh] flex items-center justify-center">
      <div className="bg-card border border-line rounded-lg p-6 sm:p-8 text-center space-y-6 w-full shadow-none">
        {/* Ikon Sukses */}
        <div className="w-16 h-16 rounded-full bg-success-bg text-success flex items-center justify-center mx-auto border border-success/30">
          <CheckCircle2 size={36} aria-hidden />
        </div>

        {/* Judul & Pasien */}
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            {formatRm(patient.rmSeq)} • {patient.nama}
          </p>
          <h1 className="text-xl sm:text-2xl font-semibold text-ink leading-tight">
            Pemeriksaan ANC Tersimpan
          </h1>
          <p className="text-xs sm:text-sm text-ink-2">
            Data pemeriksaan kehamilan berhasil dicatat ke rekam medis pasien.
          </p>
        </div>

        {/* Ringkasan HPL & Usia Gestasi */}
        <div className="bg-sunken border border-line rounded-md p-4 text-left divide-y divide-line">
          <div className="flex items-center justify-between pb-3">
            <div className="flex items-center gap-2 text-xs font-medium text-ink-2">
              <Baby size={16} className="text-teal-700" aria-hidden />
              <span>Usia Kehamilan Saat Kunjungan</span>
            </div>
            <span className="text-sm font-bold text-teal-700 tabular-nums">
              {anc.usiaKehamilanMinggu} minggu
            </span>
          </div>

          <div className="flex items-center justify-between py-3">
            <div className="flex items-center gap-2 text-xs font-medium text-ink-2">
              <Calendar size={16} className="text-teal-700" aria-hidden />
              <span>Hari Perkiraan Lahir (HPL)</span>
            </div>
            <span className="text-sm font-bold text-ink tabular-nums">
              {formatTanggal(anc.hpl)}
            </span>
          </div>

          <div className="flex items-center justify-between pt-3">
            <div className="flex items-center gap-2 text-xs font-medium text-ink-2">
              <Activity size={16} className="text-teal-700" aria-hidden />
              <span>Tanda Vital</span>
            </div>
            <span className="text-xs font-semibold text-ink tabular-nums">
              TD {anc.sistolik}/{anc.diastolik} mmHg • BB {anc.beratBadanKg.toString()} kg
            </span>
          </div>
        </div>

        {/* Tombol Aksi Kembali ke Pasien */}
        <div>
          <Link href={`/bidan/pasien/${patient.id}`}>
            <Button variant="primary" fullWidth className="flex items-center justify-center gap-2">
              <span>Kembali ke Detail Pasien</span>
              <ArrowRight size={16} aria-hidden />
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
