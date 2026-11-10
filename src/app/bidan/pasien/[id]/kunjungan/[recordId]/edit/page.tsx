import { notFound } from "next/navigation";
import { requireBidan } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatUtcToYmd } from "@/lib/pregnancy";
import { getActiveMedicinesForPrescription } from "@/lib/queries/obat";
import { getFrequentMedicineIds } from "@/lib/queries/obat-sering";
import { AncForm } from "@/components/patient/AncForm";
import { UmumForm } from "@/components/patient/umum/UmumForm";
import { ImunisasiForm } from "@/components/patient/imunisasi/ImunisasiForm";
import { KbForm } from "@/components/patient/kb/KbForm";
import type { PrescribedMedicineItem } from "@/components/obat-diberikan/types";

interface PageProps {
  params: Promise<{ id: string; recordId: string }>;
}

export async function generateMetadata({ params }: PageProps) {
  await requireBidan();
  const { recordId } = await params;
  const rec = await prisma.medicalRecord.findUnique({
    where: { id: recordId },
    select: { jenis: true },
  });
  return {
    title: rec ? `Edit Kunjungan ${rec.jenis}` : "Edit Kunjungan",
  };
}

export default async function EditVisitPage({ params }: PageProps) {
  await requireBidan();
  const { id: patientId, recordId } = await params;

  const record = await prisma.medicalRecord.findUnique({
    where: { id: recordId },
    include: {
      patient: {
        select: {
          id: true,
          nama: true,
          rmSeq: true,
          jenisKelamin: true,
          tanggalLahir: true,
          namaOrangTua: true,
          aktif: true,
        },
      },
      anc: true,
      umum: true,
      imunisasi: { include: { doses: true } },
      kb: true,
      obat: {
        include: {
          medicine: {
            select: { satuan: true },
          },
        },
      },
    },
  });

  if (!record || record.patientId !== patientId) {
    notFound();
  }

  const tanggalKunjunganYmd = formatUtcToYmd(record.tanggal);
  const terakhirDiperbarui = record.updatedAt.toISOString();

  const initialMedicines: PrescribedMedicineItem[] = record.obat.map((o) => {
    const rawJumlah = (o.jumlah || "").trim();
    const parts = rawJumlah.split(/\s+/);
    const amountPart = parts[0] || (o.jumlahKeluar ? String(o.jumlahKeluar) : "1");
    const unitPart =
      o.medicine?.satuan || (parts.length > 1 ? parts.slice(1).join(" ") : "tablet");

    return {
      recordMedicineId: o.id,
      medicineId: o.medicineId || undefined,
      namaObat: o.namaObat,
      jumlah: amountPart,
      satuan: unitPart,
      aturanPakai: o.aturanPakai || "",
      jumlahKeluar: o.jumlahKeluar ?? undefined,
      jumlahKeluarLama: o.jumlahKeluar ?? (Number(amountPart) || 0),
      satuanStok: o.medicine?.satuan || unitPart,
    };
  });

  if (record.jenis === "ANC") {
    const [pregnancyHistories, activeMedicines, frequentMedicineIds] = await Promise.all([
      prisma.pregnancyHistory.findMany({
        where: { patientId },
        orderBy: { tahun: "desc" },
      }),
      getActiveMedicinesForPrescription(),
      getFrequentMedicineIds(5),
    ]);

    const ancInitialData = record.anc
      ? {
          tanggalKunjungan: tanggalKunjunganYmd,
          hpht: formatUtcToYmd(record.anc.hpht),
          sistolik: String(record.anc.sistolik),
          diastolik: String(record.anc.diastolik),
          beratBadanKg: String(record.anc.beratBadanKg),
          tinggiBadanCm: record.anc.tinggiBadanCm != null ? String(record.anc.tinggiBadanCm) : "",
          lilaCm: record.anc.lilaCm != null ? Number(record.anc.lilaCm) : undefined,
          statusTd: record.anc.statusTd || undefined,
          tinggiFundusCm: record.anc.tinggiFundusCm != null ? Number(record.anc.tinggiFundusCm) : undefined,
          djj: record.anc.djj != null ? Number(record.anc.djj) : undefined,
          keluhan: record.keluhan || "",
          tindakan: record.tindakan || "",
          catatan: record.catatan || "",
          medicines: initialMedicines,
        }
      : undefined;

    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto space-y-6">
        <div className="border-b border-line pb-4">
          <span className="text-xs font-semibold uppercase tracking-wider text-teal-700 bg-teal-50 px-2.5 py-1 rounded-md">
            Mode Koreksi Data
          </span>
          <h1 className="text-xl sm:text-2xl font-semibold text-ink mt-2">Edit Kunjungan ANC (Kehamilan)</h1>
          <p className="text-xs text-ink-2 mt-0.5">Pasien: {record.patient.nama}</p>
        </div>
        <AncForm
          mode="edit"
          recordId={record.id}
          patientId={patientId}
          patientNama={record.patient.nama}
          rmSeq={record.patient.rmSeq}
          patientTahunLahir={record.patient.tanggalLahir.getFullYear()}
          initialData={ancInitialData}
          initialPregnancyHistories={pregnancyHistories}
          activeMedicines={activeMedicines}
          frequentMedicineIds={frequentMedicineIds}
          terakhirDiperbarui={terakhirDiperbarui}
        />
      </div>
    );
  }

  if (record.jenis === "UMUM") {
    const [activeMedicines, frequentMedicineIds] = await Promise.all([
      getActiveMedicinesForPrescription(),
      getFrequentMedicineIds(5),
    ]);

    const umumInitialData = record.umum
      ? {
          tanggalKunjungan: tanggalKunjunganYmd,
          keluhan: record.keluhan || "",
          sistolik: record.umum.sistolik,
          diastolik: record.umum.diastolik,
          suhuC: record.umum.suhuC != null ? Number(record.umum.suhuC) : null,
          nadi: record.umum.nadi,
          napas: record.umum.napas,
          beratBadanKg: record.umum.beratBadanKg != null ? Number(record.umum.beratBadanKg) : null,
          diagnosis: record.umum.diagnosis || "",
          tindakan: record.tindakan || "",
          medicines: initialMedicines,
        }
      : undefined;

    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto space-y-6">
        <div className="border-b border-line pb-4">
          <span className="text-xs font-semibold uppercase tracking-wider text-teal-700 bg-teal-50 px-2.5 py-1 rounded-md">
            Mode Koreksi Data
          </span>
          <h1 className="text-xl sm:text-2xl font-semibold text-ink mt-2">Edit Pemeriksaan Umum</h1>
          <p className="text-xs text-ink-2 mt-0.5">Pasien: {record.patient.nama}</p>
        </div>
        <UmumForm
          mode="edit"
          recordId={record.id}
          patient={{
            id: record.patient.id,
            nama: record.patient.nama,
            rmSeq: record.patient.rmSeq,
            tanggalLahir: formatUtcToYmd(record.patient.tanggalLahir),
            jenisKelamin: record.patient.jenisKelamin,
          }}
          initialData={umumInitialData}
          activeMedicines={activeMedicines}
          frequentMedicineIds={frequentMedicineIds}
          terakhirDiperbarui={terakhirDiperbarui}
        />
      </div>
    );
  }

  if (record.jenis === "IMUNISASI") {
    const imunisasiInitialData = record.imunisasi
      ? {
          tanggalKunjungan: tanggalKunjunganYmd,
          tanggalLahirPasien: formatUtcToYmd(record.patient.tanggalLahir),
          doses: record.imunisasi.doses.map((d) => ({
            jenisVaksin: d.jenisVaksin,
            dosisKe: d.dosisKe ? parseInt(String(d.dosisKe), 10) : undefined,
          })),
          beratBadanKg: record.imunisasi.beratBadanKg != null ? Number(record.imunisasi.beratBadanKg) : null,
          tinggiBadanCm: record.imunisasi.tinggiBadanCm != null ? Number(record.imunisasi.tinggiBadanCm) : null,
          lingkarKepalaCm: record.imunisasi.lingkarKepalaCm != null ? Number(record.imunisasi.lingkarKepalaCm) : null,
          tanggalBerikutnya: record.imunisasi.tanggalBerikutnya ? formatUtcToYmd(record.imunisasi.tanggalBerikutnya) : "",
          keluhan: record.keluhan || "",
          catatan: record.catatan || "",
        }
      : undefined;

    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto space-y-6">
        <div className="border-b border-line pb-4">
          <span className="text-xs font-semibold uppercase tracking-wider text-teal-700 bg-teal-50 px-2.5 py-1 rounded-md">
            Mode Koreksi Data
          </span>
          <h1 className="text-xl sm:text-2xl font-semibold text-ink mt-2">Edit Kunjungan Imunisasi</h1>
          <p className="text-xs text-ink-2 mt-0.5">Pasien: {record.patient.nama}</p>
        </div>
        <ImunisasiForm
          mode="edit"
          recordId={record.id}
          patient={{
            id: record.patient.id,
            nama: record.patient.nama,
            rmSeq: record.patient.rmSeq,
            tanggalLahir: formatUtcToYmd(record.patient.tanggalLahir),
            namaOrangTua: record.patient.namaOrangTua,
          }}
          initialData={imunisasiInitialData}
          terakhirDiperbarui={terakhirDiperbarui}
        />
      </div>
    );
  }

  if (record.jenis === "KB") {
    const kbInitialData = record.kb
      ? {
          tanggalKunjungan: tanggalKunjunganYmd,
          statusAkseptor: record.kb.statusAkseptor || "ULANG",
          hphtTerakhir: record.kb.hphtTerakhir ? formatUtcToYmd(record.kb.hphtTerakhir) : "",
          dipastikanTidakHamil: Boolean(record.kb.dipastikanTidakHamil),
          metode: record.kb.metode,
          sistolik: record.kb.sistolik,
          diastolik: record.kb.diastolik,
          beratBadanKg: record.kb.beratBadanKg != null ? Number(record.kb.beratBadanKg) : null,
          tanggalKembali: record.kb.tanggalKembali ? formatUtcToYmd(record.kb.tanggalKembali) : "",
          keluhan: record.keluhan || "",
          catatan: record.catatan || "",
        }
      : undefined;

    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto space-y-6">
        <div className="border-b border-line pb-4">
          <span className="text-xs font-semibold uppercase tracking-wider text-teal-700 bg-teal-50 px-2.5 py-1 rounded-md">
            Mode Koreksi Data
          </span>
          <h1 className="text-xl sm:text-2xl font-semibold text-ink mt-2">Edit Pelayanan KB</h1>
          <p className="text-xs text-ink-2 mt-0.5">Pasien: {record.patient.nama}</p>
        </div>
        <KbForm
          mode="edit"
          recordId={record.id}
          patient={{
            id: record.patient.id,
            nama: record.patient.nama,
            rmSeq: record.patient.rmSeq,
            tanggalLahir: formatUtcToYmd(record.patient.tanggalLahir),
          }}
          initialData={kbInitialData}
          terakhirDiperbarui={terakhirDiperbarui}
        />
      </div>
    );
  }

  notFound();
}
