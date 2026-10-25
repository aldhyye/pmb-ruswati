import Link from "next/link";
import { notFound } from "next/navigation";
import { requireBidan } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatTanggal } from "@/lib/format";
import { formatNomorRm } from "@/lib/nomor-rm";
import { hitungImt, kategoriImt, isRisikoKek } from "@/lib/anthropometry";
import { formatStatusTd } from "@/lib/td";
import { hitungStokTersedia } from "@/lib/stok";
import {
  CheckCircle2,
  ArrowRight,
  Calendar,
  Baby,
  Activity,
  AlertTriangle,
  Pill,
} from "lucide-react";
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
      obat: {
        include: {
          medicine: {
            select: {
              satuan: true,
              batches: {
                where: { jumlahSisa: { gt: 0 } },
                select: { jumlahSisa: true, kedaluwarsa: true },
              },
            },
          },
        },
      },
    },
  });

  if (!record || record.patientId !== id || !record.anc) {
    notFound();
  }

  const { anc, patient, obat } = record;
  const bbNum = Number(anc.beratBadanKg);
  const tbNum = anc.tinggiBadanCm !== null ? Number(anc.tinggiBadanCm) : null;
  const lilaNum = anc.lilaCm !== null ? Number(anc.lilaCm) : null;
  const imt = hitungImt(bbNum, tbNum);
  const kategori = imt !== null ? kategoriImt(imt) : null;
  const risikoKek = isRisikoKek(lilaNum);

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
            {formatNomorRm(patient.rmSeq)} • {patient.nama}
          </p>
          <h1 className="text-xl sm:text-2xl font-semibold text-ink leading-tight">
            Pemeriksaan ANC Tersimpan
          </h1>
          <p className="text-xs sm:text-sm text-ink-2">
            Data pemeriksaan kehamilan berhasil dicatat ke rekam medis pasien.
          </p>
        </div>

        {/* Diagnosis Risiko KEK bila LILA < 23.5 */}
        {risikoKek && (
          <div className="flex items-center gap-2 p-3 rounded-md border border-warning/40 bg-warning-bg text-warning text-xs font-semibold text-left">
            <AlertTriangle size={16} className="shrink-0" aria-hidden />
            <span>Diagnosis: Risiko KEK (Lingkar Lengan Atas &lt; 23,5 cm)</span>
          </div>
        )}

        {/* Ringkasan HPL & Usia Gestasi & Pengukuran */}
        <div className="bg-sunken border border-line rounded-md p-4 text-left divide-y divide-line text-xs">
          <div className="flex items-center justify-between pb-3">
            <div className="flex items-center gap-2 font-medium text-ink-2">
              <Baby size={16} className="text-teal-700" aria-hidden />
              <span>Usia Kehamilan Saat Kunjungan</span>
            </div>
            <span className="text-sm font-bold text-teal-700 tabular-nums">
              {anc.usiaKehamilanMinggu} minggu
            </span>
          </div>

          <div className="flex items-center justify-between py-3">
            <div className="flex items-center gap-2 font-medium text-ink-2">
              <Calendar size={16} className="text-teal-700" aria-hidden />
              <span>Hari Perkiraan Lahir (HPL)</span>
            </div>
            <span className="text-sm font-bold text-ink tabular-nums">
              {formatTanggal(anc.hpl)}
            </span>
          </div>

          <div className="flex items-center justify-between py-3">
            <div className="flex items-center gap-2 font-medium text-ink-2">
              <Activity size={16} className="text-teal-700" aria-hidden />
              <span>Tanda Vital & Berat Badan</span>
            </div>
            <span className="font-semibold text-ink tabular-nums">
              TD {anc.sistolik}/{anc.diastolik} mmHg • BB {anc.beratBadanKg.toString()} kg
            </span>
          </div>

          <div className="flex items-center justify-between py-3">
            <span className="font-medium text-ink-2">Tinggi Badan & IMT</span>
            <span className="font-semibold text-ink tabular-nums">
              TB {tbNum ? `${tbNum} cm` : "—"} • IMT{" "}
              {imt !== null ? `${imt.toString().replace(".", ",")} kg/m² (${kategori})` : "—"}
            </span>
          </div>

          <div className="flex items-center justify-between pt-3">
            <span className="font-medium text-ink-2">LILA & Status Imunisasi Td</span>
            <span className="font-semibold text-ink tabular-nums">
              LILA {lilaNum ? `${lilaNum} cm` : "—"} • Td: {formatStatusTd(anc.statusTd)}
            </span>
          </div>
        </div>

        {/* Obat yang Diberikan jika ada */}
        {obat && obat.length > 0 && (
          <div className="bg-sunken border border-line rounded-md p-4 text-left divide-y divide-line text-xs">
            <div className="flex items-center gap-2 font-semibold text-ink pb-2">
              <Pill size={16} className="text-teal-700" aria-hidden />
              <span>Obat yang Diberikan ({obat.length} obat)</span>
            </div>
            {obat.map((m) => {
              const isStock = Boolean(m.medicineId && m.medicine);
              const sisaTersedia = isStock
                ? hitungStokTersedia(m.medicine!.batches)
                : null;
              return (
                <div key={m.id} className="py-2.5 flex items-start justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-semibold text-ink">{m.namaObat}</span>
                      {(!isStock || m.jumlahKeluar === 0) && (
                        <span className="text-[10px] text-ink-2 bg-card px-1.5 py-0.5 rounded border border-line font-normal">
                          tidak mengurangi stok
                        </span>
                      )}
                    </div>
                    {isStock && m.jumlahKeluar && m.jumlahKeluar > 0 && (
                      <p className="text-[11px] text-teal-800 font-medium">
                        Stok berkurang:{" "}
                        <span className="font-semibold tabular-nums">
                          {m.jumlahKeluar} {m.medicine?.satuan || ""}
                        </span>
                        {" · "}
                        Sisa stok tersedia:{" "}
                        <span className="font-semibold tabular-nums">
                          {sisaTersedia} {m.medicine?.satuan || ""}
                        </span>
                      </p>
                    )}
                    {m.aturanPakai && (
                      <p className="text-[11px] text-ink-2">Aturan: {m.aturanPakai}</p>
                    )}
                  </div>
                  <span className="text-teal-800 font-semibold tabular-nums shrink-0 bg-teal-50 px-2 py-0.5 rounded text-xs">
                    {m.jumlah || (m.jumlahKeluar ? `${m.jumlahKeluar} ${m.medicine?.satuan || ""}` : "-")}
                  </span>
                </div>
              );
            })}
          </div>
        )}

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
