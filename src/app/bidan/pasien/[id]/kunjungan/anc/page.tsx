import { notFound } from "next/navigation";
import { requireBidan } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatUtcToYmd } from "@/lib/pregnancy";
import { bolehAnc } from "@/lib/kelayakan";
import { getActiveMedicinesForPrescription } from "@/lib/queries/obat";
import { getFrequentMedicineIds } from "@/lib/queries/obat-sering";
import { AncForm } from "@/components/patient/AncForm";

export const metadata = { title: "Pemeriksaan Kehamilan (ANC)" };

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function AncPage({ params }: PageProps) {
  // 1. Keamanan: wajib peran BIDAN
  await requireBidan();

  const { id } = await params;

  // Ambil data pasien, riwayat kehamilan, ANC terakhir, hitungan kunjungan, serta daftar obat secara paralel
  const [
    patient,
    lastAnc,
    pregnancyHistories,
    ancCount,
    activeMedicines,
    frequentMedicineIds,
  ] = await Promise.all([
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
    prisma.ancRecord.findFirst({
      where: {
        record: {
          patientId: id,
          jenis: "ANC",
        },
      },
      orderBy: {
        record: {
          tanggal: "desc",
        },
      },
      select: {
        hpht: true,
        tinggiBadanCm: true,
        statusTd: true,
      },
    }),
    prisma.pregnancyHistory.findMany({
      where: { patientId: id },
      orderBy: { tahun: "asc" },
    }),
    prisma.medicalRecord.count({
      where: {
        patientId: id,
        jenis: "ANC",
      },
    }),
    getActiveMedicinesForPrescription(),
    getFrequentMedicineIds(5),
  ]);

  if (
    !patient ||
    !patient.aktif ||
    !bolehAnc({
      jenisKelamin: patient.jenisKelamin,
      tanggalLahir: patient.tanggalLahir,
    })
  ) {
    notFound();
  }

  const isFirstAnc = ancCount === 0;

  const lastHpht = lastAnc ? formatUtcToYmd(lastAnc.hpht) : null;
  const lastTb =
    lastAnc?.tinggiBadanCm !== null && lastAnc?.tinggiBadanCm !== undefined
      ? Number(lastAnc.tinggiBadanCm)
      : null;
  const lastStatusTd = lastAnc?.statusTd || null;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto">
      <AncForm
        patientId={patient.id}
        patientNama={patient.nama}
        rmSeq={patient.rmSeq}
        patientTahunLahir={new Date(patient.tanggalLahir).getFullYear()}
        lastHpht={lastHpht}
        lastTb={lastTb}
        lastStatusTd={lastStatusTd}
        isFirstAnc={isFirstAnc}
        activeMedicines={activeMedicines}
        frequentMedicineIds={frequentMedicineIds}
        initialPregnancyHistories={pregnancyHistories.map((h) => ({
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
    </div>
  );
}
