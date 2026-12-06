import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { PrismaClient } from "@/generated/prisma/client";

export interface RingkasanBarisDb {
  dihapus: Record<string, number>;
  clinicSettings: number;
  profilesDipertahankan: number;
}

/**
 * Mengambil hanya hostname (dan port bila ada) dari DATABASE_URL.
 * Tidak pernah mengembalikan username, password, path, atau query string.
 */
export function ekstrakHostDatabase(databaseUrl: string | undefined): string {
  if (!databaseUrl || !databaseUrl.trim()) {
    return "(DATABASE_URL belum diatur)";
  }
  try {
    const parsed = new URL(databaseUrl.trim());
    if (!parsed.hostname) {
      return "(host tidak dikenal)";
    }
    return parsed.port ? `${parsed.hostname}:${parsed.port}` : parsed.hostname;
  } catch {
    return "(format URL database tidak dapat dibaca)";
  }
}

/**
 * Menghitung jumlah baris saat ini di semua tabel operasional dan profil.
 * Operasi baca saja (read-only).
 */
export async function hitungBarisSaatIni(
  prisma: PrismaClient,
): Promise<RingkasanBarisDb> {
  const [
    stockMovements,
    recordMedicines,
    vaccineDoses,
    ancRecords,
    immunizationRecords,
    kbRecords,
    generalExamRecords,
    medicalRecordRevisions,
    medicalRecords,
    pregnancyHistories,
    appointments,
    stockBatches,
    medicines,
    patients,
    clinicClosures,
    loginThrottle,
    clinicSettings,
    profilesDipertahankan,
  ] = await Promise.all([
    prisma.stockMovement.count(),
    prisma.recordMedicine.count(),
    prisma.vaccineDose.count(),
    prisma.ancRecord.count(),
    prisma.immunizationRecord.count(),
    prisma.kbRecord.count(),
    prisma.generalExamRecord.count(),
    prisma.medicalRecordRevision.count(),
    prisma.medicalRecord.count(),
    prisma.pregnancyHistory.count(),
    prisma.appointment.count(),
    prisma.stockBatch.count(),
    prisma.medicine.count(),
    prisma.patient.count(),
    prisma.clinicClosure.count(),
    prisma.loginThrottle.count(),
    prisma.clinicSetting.count(),
    prisma.profile.count(),
  ]);

  return {
    dihapus: {
      stock_movements: stockMovements,
      record_medicines: recordMedicines,
      vaccine_doses: vaccineDoses,
      anc_records: ancRecords,
      immunization_records: immunizationRecords,
      kb_records: kbRecords,
      general_exam_records: generalExamRecords,
      medical_record_revisions: medicalRecordRevisions,
      medical_records: medicalRecords,
      pregnancy_histories: pregnancyHistories,
      appointments,
      stock_batches: stockBatches,
      medicines,
      patients,
      clinic_closures: clinicClosures,
      login_throttle: loginThrottle,
    },
    clinicSettings,
    profilesDipertahankan,
  };
}

function serializeJsonAman(data: unknown): string {
  return JSON.stringify(
    data,
    (_key, value: unknown) =>
      typeof value === "bigint" ? value.toString() : value,
    2,
  );
}

/**
 * Mengekspor seluruh tabel yang akan dihapus atau direset ke berkas JSON
 * di dalam folder backupDir sebelum transaksi penghapusan dijalankan.
 * Bila ada kegagalan baca/tulis, fungsi melempar galat untuk membatalkan proses.
 */
export async function eksporBackupJson(
  prisma: PrismaClient,
  backupDir: string,
): Promise<{ jumlahBerkas: number; totalBaris: number }> {
  await mkdir(backupDir, { recursive: true });

  const daftarTabel: Array<{ nama: string; ambil: () => Promise<unknown[]> }> = [
    { nama: "clinic_settings", ambil: () => prisma.clinicSetting.findMany() },
    { nama: "clinic_closures", ambil: () => prisma.clinicClosure.findMany() },
    { nama: "login_throttle", ambil: () => prisma.loginThrottle.findMany() },
    { nama: "patients", ambil: () => prisma.patient.findMany() },
    { nama: "pregnancy_histories", ambil: () => prisma.pregnancyHistory.findMany() },
    { nama: "appointments", ambil: () => prisma.appointment.findMany() },
    { nama: "medicines", ambil: () => prisma.medicine.findMany() },
    { nama: "stock_batches", ambil: () => prisma.stockBatch.findMany() },
    { nama: "medical_records", ambil: () => prisma.medicalRecord.findMany() },
    { nama: "anc_records", ambil: () => prisma.ancRecord.findMany() },
    { nama: "immunization_records", ambil: () => prisma.immunizationRecord.findMany() },
    { nama: "vaccine_doses", ambil: () => prisma.vaccineDose.findMany() },
    { nama: "kb_records", ambil: () => prisma.kbRecord.findMany() },
    { nama: "general_exam_records", ambil: () => prisma.generalExamRecord.findMany() },
    { nama: "record_medicines", ambil: () => prisma.recordMedicine.findMany() },
    { nama: "stock_movements", ambil: () => prisma.stockMovement.findMany() },
    { nama: "medical_record_revisions", ambil: () => prisma.medicalRecordRevision.findMany() },
  ];

  let totalBaris = 0;

  for (const tabel of daftarTabel) {
    const rows = await tabel.ambil();
    totalBaris += rows.length;
    const targetPath = path.join(backupDir, `${tabel.nama}.json`);
    await writeFile(targetPath, serializeJsonAman(rows), "utf8");
  }

  return { jumlahBerkas: daftarTabel.length, totalBaris };
}
