import { notFound, redirect } from "next/navigation";
import { requireBidan } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { bolehKb } from "@/lib/kelayakan";
import { KbForm } from "@/components/patient/kb/KbForm";

export const metadata = { title: "Pencatatan Pelayanan KB" };

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function KbPage({ params }: PageProps) {
  // 1. Keamanan: wajib peran BIDAN
  await requireBidan();

  const { id } = await params;

  // 2. Ambil data pasien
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

  // 3. Validasi kelayakan KB di server
  if (
    !bolehKb({
      jenisKelamin: patient.jenisKelamin,
      tanggalLahir: patient.tanggalLahir,
    })
  ) {
    redirect(`/bidan/pasien/${patient.id}/kunjungan/baru`);
  }

  return (
    <KbForm
      patient={{
        id: patient.id,
        nama: patient.nama,
        rmSeq: patient.rmSeq,
        tanggalLahir: patient.tanggalLahir.toISOString().split("T")[0],
      }}
    />
  );
}
