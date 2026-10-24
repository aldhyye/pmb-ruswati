import { notFound } from "next/navigation";
import { requireBidan } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hitungUsiaKehamilan, getTodayJakartaYmd } from "@/lib/pregnancy";
import { hitungGpa, isSedangHamil } from "@/lib/gpa";
import { bolehAnc, bolehImunisasi } from "@/lib/kelayakan";
import { PatientHeader } from "@/components/patient/PatientHeader";
import { Tabs } from "@/components/ui/Tabs";
import { Toast } from "@/components/ui/Toast";
import { PregnancyHistoryTab } from "@/components/patient/PregnancyHistoryTab";
import { FileText, User, Baby, Activity } from "lucide-react";
import { PatientRecordsTab } from "./_components/patient-records-tab";
import { PatientIdentityTab } from "./_components/patient-identity-tab";
import { PatientGrowthTab } from "./_components/patient-growth-tab";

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
          imunisasi: {
            include: {
              doses: true,
            },
          },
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
    if (usiaTerkini.minggu <= 42) {
      kehamilanAktif = {
        usiaMinggu: usiaTerkini.minggu,
        hpl: lastAncRecord.anc.hpl,
      };
    }
  }

  // Hitung status kehamilan & GPA (Gravida, Para, Abortus)
  const sedangHamil = isSedangHamil(lastAncRecord?.anc?.hpl);
  const hasHistory = patient.pregnancyHistory.length > 0;
  const gpaResult =
    hasHistory || sedangHamil
      ? hitungGpa(patient.pregnancyHistory, sedangHamil)
      : null;

  // Serialisasikan objek records agar tidak ada class instance yang dikirim ke Client Component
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

  // Tab Riwayat kehamilan tampil HANYA bila bolehAnc benar DAN (pasien punya minimal satu ANC ATAU minimal satu riwayat)
  const eligibleAnc = bolehAnc({
    jenisKelamin: patient.jenisKelamin,
    tanggalLahir: patient.tanggalLahir,
  });
  const hasAncRecord = patient.records.some((r) => r.jenis === "ANC");
  const showTabKehamilan = eligibleAnc && (hasAncRecord || hasHistory);

  // Tab Tumbuh kembang tampil bila bolehImunisasi dan pasien punya minimal satu catatan imunisasi
  const eligibleImunisasi = bolehImunisasi({
    tanggalLahir: patient.tanggalLahir,
  });
  const imunisasiRecords = patient.records.filter(
    (r) => r.jenis === "IMUNISASI" && r.imunisasi,
  );
  const showTabTumbuhKembang = eligibleImunisasi && imunisasiRecords.length > 0;
  const growthRecords = imunisasiRecords.map((r) => ({
    id: r.id,
    tanggal: r.tanggal,
    beratBadanKg: r.imunisasi?.beratBadanKg ? Number(r.imunisasi.beratBadanKg) : null,
    tinggiBadanCm: r.imunisasi?.tinggiBadanCm ? Number(r.imunisasi.tinggiBadanCm) : null,
    lingkarKepalaCm: r.imunisasi?.lingkarKepalaCm ? Number(r.imunisasi.lingkarKepalaCm) : null,
    tanggalBerikutnya: r.imunisasi?.tanggalBerikutnya,
    doses: r.imunisasi?.doses.map((d) => ({
      jenisVaksin: d.jenisVaksin,
      dosisKe: d.dosisKe,
    })) || [],
  }));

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

      {/* Tabs Riwayat Kunjungan, Tumbuh Kembang, Riwayat Kehamilan, & Identitas */}
      <Tabs
        items={[
          {
            id: "riwayat",
            label: "Riwayat Kunjungan",
            icon: <FileText size={16} />,
            content: <PatientRecordsTab records={records} />,
          },
          ...(showTabTumbuhKembang
            ? [
                {
                  id: "tumbuh-kembang",
                  label: "Tumbuh Kembang",
                  icon: <Activity size={16} />,
                  content: (
                    <PatientGrowthTab
                      patientBirthDate={patient.tanggalLahir}
                      growthRecords={growthRecords}
                    />
                  ),
                },
              ]
            : []),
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
            content: <PatientIdentityTab patient={patient} />,
          },
        ]}
        defaultTabId={records.length > 0 ? "riwayat" : "identitas"}
      />
    </div>
  );
}
