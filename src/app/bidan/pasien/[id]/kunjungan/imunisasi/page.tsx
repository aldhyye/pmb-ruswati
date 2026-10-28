import { notFound, redirect } from "next/navigation";
import { requireBidan } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { bolehImunisasi } from "@/lib/kelayakan";
import { ImunisasiForm } from "@/components/patient/imunisasi/ImunisasiForm";
import type { LastGrowthRecord } from "@/components/patient/imunisasi/types";

export const metadata = { title: "Pencatatan Imunisasi & Tumbuh Kembang" };

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function ImunisasiPage({ params }: PageProps) {
  // 1. Keamanan: wajib peran BIDAN
  await requireBidan();

  const { id } = await params;

  // 2. Ambil data pasien dan catatan tumbuh kembang terakhir secara paralel
  const [patient, lastRecord] = await Promise.all([
    prisma.patient.findUnique({
      where: { id },
      select: {
        id: true,
        nama: true,
        rmSeq: true,
        jenisKelamin: true,
        tanggalLahir: true,
        namaOrangTua: true,
        aktif: true,
      },
    }),
    prisma.medicalRecord.findFirst({
      where: {
        patientId: id,
        jenis: "IMUNISASI",
      },
      orderBy: {
        tanggal: "desc",
      },
      select: {
        tanggal: true,
        imunisasi: {
          select: {
            beratBadanKg: true,
            tinggiBadanCm: true,
            lingkarKepalaCm: true,
          },
        },
      },
    }),
  ]);

  if (!patient || !patient.aktif) {
    notFound();
  }

  // 3. Validasi kelayakan imunisasi di server
  if (!bolehImunisasi({ tanggalLahir: patient.tanggalLahir })) {
    redirect(`/bidan/pasien/${patient.id}/kunjungan/baru`);
  }

  let lastGrowth: LastGrowthRecord | null = null;
  if (lastRecord && lastRecord.imunisasi) {
    lastGrowth = {
      tanggal: lastRecord.tanggal,
      beratBadanKg: lastRecord.imunisasi.beratBadanKg
        ? Number(lastRecord.imunisasi.beratBadanKg)
        : null,
      tinggiBadanCm: lastRecord.imunisasi.tinggiBadanCm
        ? Number(lastRecord.imunisasi.tinggiBadanCm)
        : null,
      lingkarKepalaCm: lastRecord.imunisasi.lingkarKepalaCm
        ? Number(lastRecord.imunisasi.lingkarKepalaCm)
        : null,
    };
  }

  return (
    <ImunisasiForm
      patient={{
        id: patient.id,
        nama: patient.nama,
        rmSeq: patient.rmSeq,
        tanggalLahir: patient.tanggalLahir.toISOString().split("T")[0],
        namaOrangTua: patient.namaOrangTua,
      }}
      lastGrowth={lastGrowth}
    />
  );
}
