import { notFound } from "next/navigation";
import { requireBidan } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDateForInput } from "@/lib/format";
import { PatientForm } from "@/components/patient/PatientForm";

export const metadata = { title: "Ubah Data Pasien" };

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function UbahPasienPage({ params }: PageProps) {
  // 1. Keamanan: wajib peran BIDAN
  await requireBidan();

  const { id } = await params;

  const patient = await prisma.patient.findUnique({
    where: { id },
    select: {
      id: true,
      nama: true,
      tanggalLahir: true,
      jenisKelamin: true,
      alamat: true,
      telepon: true,
      namaOrangTua: true,
      aktif: true,
    },
  });

  if (!patient || !patient.aktif) {
    notFound();
  }

  const initialData = {
    id: patient.id,
    nama: patient.nama,
    tanggalLahir: formatDateForInput(patient.tanggalLahir),
    jenisKelamin: patient.jenisKelamin,
    alamat: patient.alamat,
    telepon: patient.telepon,
    namaOrangTua: patient.namaOrangTua,
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto">
      <PatientForm isEdit initialData={initialData} />
    </div>
  );
}
