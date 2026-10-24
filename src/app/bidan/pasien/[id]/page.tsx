import { notFound } from "next/navigation";
import Link from "next/link";
import { requireBidan } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatTanggal, formatUmur } from "@/lib/format";
import { hitungUsiaKehamilan, getTodayJakartaYmd } from "@/lib/pregnancy";
import { hitungGpa, isSedangHamil } from "@/lib/gpa";
import { bolehAnc } from "@/lib/kelayakan";
import { PatientHeader } from "@/components/patient/PatientHeader";
import { DeactivatePatientButton } from "@/components/patient/DeactivatePatientButton";
import { TimelineItem } from "@/components/patient/TimelineItem";
import { Tabs } from "@/components/ui/Tabs";
import { EmptyState } from "@/components/ui/EmptyState";
import { Badge } from "@/components/ui/Badge";
import { Toast } from "@/components/ui/Toast";
import { PregnancyHistoryTab } from "@/components/patient/PregnancyHistoryTab";
import {
  FileText,
  User,
  UserCheck,
  UserX,
  Edit3,
  Baby,
} from "lucide-react";

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ toast?: string }>;
}

export async function generateMetadata({ params }: PageProps) {
  const { id } = await params;
  const patient = await prisma.patient.findUnique({
    where: { id },
    select: { nama: true },
  });
  return {
    title: patient ? `${patient.nama} | Detail Pasien` : "Detail Pasien",
  };
}

export default async function DetailPasienPage({
  params,
  searchParams,
}: PageProps) {
  // 1. Keamanan: wajib peran BIDAN
  await requireBidan();

  const { id } = await params;
  const resolvedSearchParams = await searchParams;
  const toastMessage = resolvedSearchParams.toast;

  const patient = await prisma.patient.findUnique({
    where: { id },
    include: {
      profile: {
        select: { email: true },
      },
      pregnancyHistory: {
        orderBy: { tahun: "asc" },
      },
      records: {
        orderBy: { tanggal: "desc" },
        include: {
          anc: true,
        },
      },
    },
  });


  if (!patient || !patient.aktif) {
    notFound();
  }

  // Hitung status kehamilan terkini dari catatan ANC terakhir
  const lastAncRecord = patient.records.find((r) => r.jenis === "ANC" && r.anc);
  let kehamilanAktif: { usiaMinggu: number; hpl: Date } | null = null;

  if (lastAncRecord && lastAncRecord.anc) {
    const todayYmd = getTodayJakartaYmd();
    const usiaTerkini = hitungUsiaKehamilan(lastAncRecord.anc.hpht, todayYmd);
    // Jika usia gestasi <= 42 minggu, tampilkan badge kehamilan aktif
    if (usiaTerkini.minggu <= 42) {
      kehamilanAktif = {
        usiaMinggu: usiaTerkini.minggu,
        hpl: lastAncRecord.anc.hpl,
      };
    }
  }

  // Hitung status kehamilan & GPA (Gravida, Para, Abortus)
  // sedangHamil = ANC terakhir punya HPL >= (hari ini zona Asia/Jakarta dikurangi 14 hari)
  const sedangHamil = isSedangHamil(lastAncRecord?.anc?.hpl);
  const hasHistory = patient.pregnancyHistory.length > 0;
  const gpaResult =
    hasHistory || sedangHamil
      ? hitungGpa(patient.pregnancyHistory, sedangHamil)
      : null;

  // Serialisasikan objek records agar tidak ada class instance (seperti Prisma Decimal) yang dikirim ke Client Component
  const records = patient.records.map((rec) => ({
    id: rec.id,
    jenis: rec.jenis,
    tanggal: rec.tanggal,
    keluhan: rec.keluhan,
    tindakan: rec.tindakan,
    catatan: rec.catatan,
    anc: rec.anc
      ? {
          hpht: rec.anc.hpht,
          hpl: rec.anc.hpl,
          usiaKehamilanMinggu: rec.anc.usiaKehamilanMinggu,
          sistolik: rec.anc.sistolik,
          diastolik: rec.anc.diastolik,
          beratBadanKg: Number(rec.anc.beratBadanKg),
          tinggiBadanCm:
            rec.anc.tinggiBadanCm !== null && rec.anc.tinggiBadanCm !== undefined
              ? Number(rec.anc.tinggiBadanCm)
              : null,
          lilaCm:
            rec.anc.lilaCm !== null && rec.anc.lilaCm !== undefined
              ? Number(rec.anc.lilaCm)
              : null,
          statusTd: rec.anc.statusTd,
          tinggiFundusCm:
            rec.anc.tinggiFundusCm !== null ? Number(rec.anc.tinggiFundusCm) : null,
          djj: rec.anc.djj,
        }
      : null,
  }));


  // Tab 1: Riwayat Kunjungan
  const riwayatContent = (
    <div className="py-2">
      {records.length === 0 ? (
        <EmptyState
          icon={<FileText size={28} />}
          title="Belum ada kunjungan tercatat."
          description="Kunjungan dan rekam medis pasien akan tampil di sini setelah pemeriksaan dicatat."
        />
      ) : (
        <div className="space-y-1">
          <div className="pb-3 flex items-center justify-between text-xs text-ink-2">
            <span>Menampilkan seluruh riwayat pemeriksaan (terbaru di atas)</span>
            <span className="font-semibold text-teal-700 tabular-nums">
              {records.length} kunjungan
            </span>
          </div>

          <div className="pt-2">
            {records.map((rec, idx) => (
              <TimelineItem
                key={rec.id}
                record={rec}
                isFirst={idx === 0}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );

  // Tab 2: Identitas Lengkap
  const identitasContent = (
    <div className="bg-card border border-line rounded-lg p-5 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-line">
        <div>
          <h2 className="text-base font-semibold text-ink">
            Identitas Lengkap Pasien
          </h2>
          <p className="text-xs sm:text-sm text-ink-2 mt-0.5">
            Informasi demografi dan administrasi pasien
          </p>
        </div>

        <Link
          href={`/bidan/pasien/${patient.id}/ubah`}
          className="inline-flex items-center gap-1.5 min-h-12 px-4 text-xs font-semibold rounded-md border border-line bg-card text-ink hover:bg-sunken transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700 self-start sm:self-auto"
        >
          <Edit3 size={14} aria-hidden />
          <span>Ubah Data</span>
        </Link>
      </div>

      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 text-sm">
        <div>
          <dt className="text-xs font-medium text-ink-2">Nama Lengkap</dt>
          <dd className="font-semibold text-ink mt-0.5">{patient.nama}</dd>
        </div>

        <div>
          <dt className="text-xs font-medium text-ink-2">Jenis Kelamin</dt>
          <dd className="font-semibold text-ink mt-0.5">
            {patient.jenisKelamin === "PEREMPUAN" ? "Perempuan" : "Laki-laki"}
          </dd>
        </div>

        <div>
          <dt className="text-xs font-medium text-ink-2">Tanggal Lahir</dt>
          <dd className="font-semibold text-ink mt-0.5 tabular-nums">
            {formatTanggal(patient.tanggalLahir)} ({formatUmur(patient.tanggalLahir)})
          </dd>
        </div>

        <div>
          <dt className="text-xs font-medium text-ink-2">Nama Orang Tua / Wali</dt>
          <dd className="font-semibold text-ink mt-0.5">
            {patient.namaOrangTua || "—"}
          </dd>
        </div>

        <div>
          <dt className="text-xs font-medium text-ink-2">Nomor Telepon</dt>
          <dd className="font-semibold text-ink mt-0.5 tabular-nums">
            {patient.telepon || "—"}
          </dd>
        </div>

        <div className="sm:col-span-2">
          <dt className="text-xs font-medium text-ink-2">Alamat Lengkap</dt>
          <dd className="font-medium text-ink mt-0.5 leading-relaxed">
            {patient.alamat}
          </dd>
        </div>

        <div>
          <dt className="text-xs font-medium text-ink-2">Status Akun</dt>
          <dd className="mt-1">
            {patient.userId ? (
              <div className="space-y-1">
                <Badge variant="success" icon={<UserCheck size={12} />}>
                  Akun tertaut
                </Badge>
                {patient.profile?.email && (
                  <p className="text-xs text-ink-2">
                    Email: {patient.profile.email}
                  </p>
                )}
              </div>
            ) : (
              <Badge variant="neutral" icon={<UserX size={12} />}>
                Tanpa akun
              </Badge>
            )}
          </dd>
        </div>

        <div>
          <dt className="text-xs font-medium text-ink-2">Terdaftar Sejak</dt>
          <dd className="font-medium text-ink mt-0.5 tabular-nums">
            {formatTanggal(patient.createdAt)}
          </dd>
        </div>
      </dl>

      {/* Zona Bahaya / Penonaktifan */}
      <div className="pt-6 border-t border-line flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-danger">
            Penonaktifan Pasien
          </p>
          <p className="text-xs text-ink-2 mt-0.5">
            Pasien yang dinonaktifkan tidak akan muncul di daftar pencarian aktif.
          </p>
        </div>

        <DeactivatePatientButton
          patientId={patient.id}
          patientNama={patient.nama}
        />
      </div>
    </div>
  );

  // Tab Riwayat kehamilan tampil HANYA bila bolehAnc benar DAN (pasien punya minimal satu ANC ATAU minimal satu riwayat)
  const eligibleAnc = bolehAnc({
    jenisKelamin: patient.jenisKelamin,
    tanggalLahir: patient.tanggalLahir,
  });
  const hasAncRecord = patient.records.some((r) => r.jenis === "ANC");
  const showTabKehamilan = eligibleAnc && (hasAncRecord || hasHistory);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-6">
      {/* Toast Notifikasi */}
      {toastMessage && (
        <Toast message={decodeURIComponent(toastMessage)} type="success" />
      )}

      {/* Header Menempel (Sticky) */}
      <PatientHeader
        id={patient.id}
        nama={patient.nama}
        rmSeq={patient.rmSeq}
        tanggalLahir={patient.tanggalLahir}
        userId={patient.userId}
        namaOrangTua={patient.namaOrangTua}
        kehamilanAktif={kehamilanAktif}
        gpa={gpaResult}
      />

      {/* Tabs Riwayat Kunjungan, Riwayat Kehamilan (kondisional), & Identitas */}
      <Tabs
        items={[
          {
            id: "riwayat",
            label: "Riwayat Kunjungan",
            icon: <FileText size={16} />,
            content: riwayatContent,
          },
          ...(showTabKehamilan
            ? [
                {
                  id: "kehamilan",
                  label: "Riwayat Kehamilan",
                  icon: <Baby size={16} />,
                  content: (
                    <PregnancyHistoryTab
                      patientId={patient.id}
                      patientTahunLahir={new Date(patient.tanggalLahir).getFullYear()}
                      sedangHamil={sedangHamil}
                      initialHistories={patient.pregnancyHistory.map((h) => ({
                        id: h.id,
                        patientId: h.patientId,
                        tahun: h.tahun,
                        hasil: h.hasil,
                        usiaKehamilanMinggu: h.usiaKehamilanMinggu,
                        kembar: h.kembar,
                        beratLahirGram: h.beratLahirGram,
                        caraPersalinan: h.caraPersalinan,
                        penolong: h.penolong,
                        masalah: h.masalah,
                      }))}
                    />
                  ),
                },
              ]
            : []),
          {
            id: "identitas",
            label: "Identitas Pasien",
            icon: <User size={16} />,
            content: identitasContent,
          },
        ]}
        defaultTabId={records.length > 0 ? "riwayat" : "identitas"}
      />

    </div>
  );
}
