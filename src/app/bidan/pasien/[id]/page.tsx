import { notFound } from "next/navigation";
import { requireBidan } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hitungUsiaKehamilan, getTodayJakartaYmd } from "@/lib/pregnancy";
import { hitungGpa, isSedangHamil } from "@/lib/gpa";
import { bolehAnc } from "@/lib/kelayakan";
import { PatientHeader } from "@/components/patient/PatientHeader";
import { Tabs } from "@/components/ui/Tabs";
import { Toast } from "@/components/ui/Toast";
import { PregnancyHistoryTab } from "@/components/patient/PregnancyHistoryTab";
import { FileText, User, Baby, Activity } from "lucide-react";
import { PatientRecordsTab } from "./_components/patient-records-tab";
import { PatientIdentityTab } from "./_components/patient-identity-tab";
import { PatientGrowthTab } from "./_components/patient-growth-tab";
import {
  getPatientRecordsHistory,
  getPatientGrowthHistory,
  getPatientPregnancyHistory,
} from "@/lib/queries/riwayat";
import { parsePeriode } from "@/lib/periode";
import { UKURAN_HALAMAN_BARIS, UKURAN_HALAMAN_KARTU } from "@/lib/paginasi";

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    toast?: string;
    hal?: string;
    jenis?: string;
    dari?: string;
    sampai?: string;
    tab?: string;
    kembali?: string;
  }>;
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

  const periode = parsePeriode(resolvedSearchParams);

  // 2. Ambil data pasien dan riwayat secara paralel
  const [patient, lastAncRecord, totalPregnancyHistory, recordsResult, growthResult, pregnancyResult] =
    await Promise.all([
      prisma.patient.findUnique({
        where: { id },
        include: {
          profile: {
            select: {
              id: true,
              email: true,
              patients: {
                select: {
                  id: true,
                  nama: true,
                  rmSeq: true,
                  tanggalLahir: true,
                  telepon: true,
                  aktif: true,
                },
                orderBy: { createdAt: "asc" },
              },
            },
          },
        },
      }),
      prisma.medicalRecord.findFirst({
        where: { patientId: id, jenis: "ANC", anc: { isNot: null } },
        orderBy: { tanggal: "desc" },
        select: {
          anc: {
            select: { hpht: true, hpl: true },
          },
        },
      }),
      prisma.pregnancyHistory.count({
        where: { patientId: id },
      }),
      getPatientRecordsHistory({
        patientId: id,
        halaman: resolvedSearchParams.hal,
        ukuran: UKURAN_HALAMAN_KARTU,
        jenis: resolvedSearchParams.jenis,
        dari: periode.dari,
        sampai: periode.sampai,
      }),
      getPatientGrowthHistory(
        id,
        resolvedSearchParams.hal,
        UKURAN_HALAMAN_BARIS,
        periode.dari,
        periode.sampai,
      ),
      getPatientPregnancyHistory(id, resolvedSearchParams.hal ? Number(resolvedSearchParams.hal) : 1),
    ]);

  if (!patient) {
    notFound();
  }

  // Hitung status kehamilan terkini dari catatan ANC terakhir
  let kehamilanAktif: { usiaMinggu: number; hpl: Date } | null = null;
  if (lastAncRecord?.anc) {
    const todayYmd = getTodayJakartaYmd();
    const usiaTerkini = hitungUsiaKehamilan(lastAncRecord.anc.hpht, todayYmd);
    if (usiaTerkini.minggu <= 42) {
      kehamilanAktif = {
        usiaMinggu: usiaTerkini.minggu,
        hpl: lastAncRecord.anc.hpl,
      };
    }
  }

  // Hitung GPA (Gravida, Para, Abortus)
  const sedangHamil = isSedangHamil(lastAncRecord?.anc?.hpl);
  const hasHistory = totalPregnancyHistory > 0;
  const gpaResult =
    hasHistory || sedangHamil
      ? hitungGpa(pregnancyResult.histories, sedangHamil)
      : null;

  // Syarat tab Kehamilan & Tumbuh Kembang
  const eligibleAnc = bolehAnc({
    jenisKelamin: patient.jenisKelamin,
    tanggalLahir: patient.tanggalLahir,
  });
  const hasAncRecord = Boolean(lastAncRecord);
  const showTabKehamilan = eligibleAnc && (hasAncRecord || hasHistory);
  const showTabTumbuhKembang = growthResult.total > 0;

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
        kembali={resolvedSearchParams.kembali}
        aktif={patient.aktif}
      />

      {/* Tabs Riwayat Kunjungan, Tumbuh Kembang, Riwayat Kehamilan, & Identitas */}
      <Tabs
        items={[
          {
            id: "riwayat",
            label: "Riwayat Kunjungan",
            icon: <FileText size={16} />,
            content: (
              <PatientRecordsTab
                patientId={patient.id}
                groups={recordsResult.groups}
                total={recordsResult.total}
                paginasi={recordsResult.paginasi}
                currentJenis={resolvedSearchParams.jenis}
                currentDari={periode.dari}
                currentSampai={periode.sampai}
              />
            ),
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
                      growthRecords={growthResult.growthRecords}
                      total={growthResult.total}
                      paginasi={growthResult.paginasi}
                      currentDari={periode.dari}
                      currentSampai={periode.sampai}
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
                      initialHistories={pregnancyResult.histories.map((h) => ({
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
                      paginasi={pregnancyResult.paginasi}
                      shouldPaginate={pregnancyResult.shouldPaginate}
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
        defaultTabId={
          resolvedSearchParams.tab || (recordsResult.total > 0 ? "riwayat" : "identitas")
        }
      />
    </div>
  );
}
