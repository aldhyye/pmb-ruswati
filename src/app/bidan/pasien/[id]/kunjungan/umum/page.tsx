import { notFound } from "next/navigation";
import { requireBidan } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { UmumForm } from "@/components/patient/umum/UmumForm";

export const metadata = { title: "Pencatatan Pemeriksaan Umum" };

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function UmumPage({ params }: PageProps) {
  // 1. Keamanan: wajib peran BIDAN
  await requireBidan();

  const { id } = await params;

  // 2. Ambil data pasien (layanan umum terbuka untuk semua pasien aktif)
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

  return (
    <UmumForm
      patient={{
        id: patient.id,
        nama: patient.nama,
        rmSeq: patient.rmSeq,
        jenisKelamin: patient.jenisKelamin,
        tanggalLahir: patient.tanggalLahir.toISOString().split("T")[0],
      }}
    />
  );
}
