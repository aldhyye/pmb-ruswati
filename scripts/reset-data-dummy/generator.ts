import type { DummyDataset } from "./types";
import { generateDataPasien } from "./data-pasien";
import { generateDataObat } from "./data-obat";
import { generateDataKunjungan } from "./data-kunjungan";
import { generateDataJanji } from "./data-janji";
import { verifikasiKonsistensiDataset } from "./verifikasi";

export { verifikasiKonsistensiDataset };

/**
 * Menghasilkan seluruh dataset dummy fiktif secara deterministik terhadap todayYmd.
 * Tidak terhubung ke database (100% murni).
 */
export function generateDummyDataset(
  todayYmd: string,
  bidanProfileId: string | null = null,
): DummyDataset {
  const { patients, pregnancyHistories } = generateDataPasien(todayYmd);
  const { medicines, stockBatches, stockMovements } = generateDataObat(todayYmd);
  const kunjungan = generateDataKunjungan(
    todayYmd,
    patients,
    medicines,
    stockBatches,
    stockMovements,
    bidanProfileId,
  );
  const appointments = generateDataJanji(
    todayYmd,
    patients,
    kunjungan.medicalRecords,
  );

  return {
    todayYmd,
    patients,
    pregnancyHistories,
    medicines,
    stockBatches,
    stockMovements,
    medicalRecords: kunjungan.medicalRecords,
    ancRecords: kunjungan.ancRecords,
    immunizationRecords: kunjungan.immunizationRecords,
    vaccineDoses: kunjungan.vaccineDoses,
    kbRecords: kunjungan.kbRecords,
    generalExamRecords: kunjungan.generalExamRecords,
    recordMedicines: kunjungan.recordMedicines,
    revisions: kunjungan.revisions,
    appointments,
  };
}

/**
 * Ringkasan jumlah baris per tabel yang akan dibuat oleh dataset dummy.
 */
export function ringkasanJumlahDataset(
  dataset: DummyDataset,
): Record<string, number> {
  return {
    patients: dataset.patients.length,
    pregnancy_histories: dataset.pregnancyHistories.length,
    medicines: dataset.medicines.length,
    stock_batches: dataset.stockBatches.length,
    stock_movements: dataset.stockMovements.length,
    medical_records: dataset.medicalRecords.length,
    anc_records: dataset.ancRecords.length,
    immunization_records: dataset.immunizationRecords.length,
    vaccine_doses: dataset.vaccineDoses.length,
    kb_records: dataset.kbRecords.length,
    general_exam_records: dataset.generalExamRecords.length,
    record_medicines: dataset.recordMedicines.length,
    medical_record_revisions: dataset.revisions.length,
    appointments: dataset.appointments.length,
  };
}
