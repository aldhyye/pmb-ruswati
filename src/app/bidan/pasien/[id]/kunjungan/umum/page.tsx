import { notFound } from "next/navigation";
import { requireBidan } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getActiveMedicinesForPrescription } from "@/lib/queries/obat";
import { getFrequentMedicineIds } from "@/lib/queries/obat-sering";
import { UmumForm } from "@/components/patient/umum/UmumForm";

export const metadata = { title: "Pencatatan Pemeriksaan Umum" };

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function UmumPage({ params }: PageProps) {
  // 1. Keamanan: wajib peran BIDAN
  await requireBidan();

  const { id } = await params;

  // 2. Ambil data pasien, obat aktif, dan daftar obat sering dipakai
  const [patient, activeMedicines, frequentMedicineIds] = await Promise.all([
    prisma.patient.findUnique({
      where: { id },
      select: {
        id: true,
        nama: true,
        rmSeq: true,
        jenisKelamin: true,
        tanggalLahir: true,
        aktif: true,
      },
    }),
    getActiveMedicinesForPrescription(),
    getFrequentMedicineIds(5),
  ]);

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
      activeMedicines={activeMedicines}
      frequentMedicineIds={frequentMedicineIds}
    />
  );
}
