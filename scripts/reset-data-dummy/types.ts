import type {
  AlasanStok,
  CaraPersalinan,
  HasilKehamilan,
  JenisKelamin,
  JenisKunjungan,
  PenolongPersalinan,
  StatusAkseptor,
  StatusBooking,
  StatusTd,
  TipeStok,
} from "@/generated/prisma/client";
import type { SnapshotSebelumRecord } from "@/lib/queries/revisi-kunjungan";

export type KelompokPasien =
  | "BAYI"
  | "BALITA_IMUNISASI"
  | "BALITA_UMUM"
  | "ANAK"
  | "REMAJA"
  | "IBU_HAMIL"
  | "AKSEPTOR_KB"
  | "DEWASA"
  | "LANSIA";

export interface DummyPatient {
  id: string;
  kelompok: KelompokPasien;
  nama: string;
  tanggalLahirYmd: string;
  jenisKelamin: JenisKelamin;
  alamat: string;
  telepon: string;
  namaOrangTua: string | null;
  aktif: boolean;
  userId: null;
  createdAt: Date;
}

export interface DummyPregnancyHistory {
  id: string;
  patientId: string;
  tahun: number;
  hasil: HasilKehamilan;
  usiaKehamilanMinggu: number | null;
  kembar: boolean;
  beratLahirGram: number | null;
  caraPersalinan: CaraPersalinan | null;
  penolong: PenolongPersalinan | null;
  masalah: string | null;
}

export interface DummyMedicine {
  id: string;
  kode: string;
  nama: string;
  satuan: string;
  stok: number;
  batasMinimum: number;
  aktif: boolean;
}

export interface DummyStockBatch {
  id: string;
  medicineId: string;
  kedaluwarsaYmd: string | null;
  jumlahAwal: number;
  jumlahSisa: number;
  createdAt: Date;
}

export interface DummyStockMovement {
  id: string;
  medicineId: string;
  batchId: string | null;
  recordMedicineId: string | null;
  tipe: TipeStok;
  alasan: AlasanStok;
  jumlah: number;
  kedaluwarsaYmd: string | null;
  catatan: string | null;
  createdAt: Date;
}

export interface DummyMedicalRecord {
  id: string;
  patientId: string;
  jenis: JenisKunjungan;
  tanggalYmd: string;
  tanggal: Date;
  keluhan: string | null;
  tindakan: string | null;
  catatan: string | null;
  createdAt: Date;
}

export interface DummyAncRecord {
  recordId: string;
  hphtYmd: string;
  hplYmd: string;
  usiaKehamilanMinggu: number;
  sistolik: number;
  diastolik: number;
  beratBadanKg: number;
  tinggiBadanCm: number | null;
  lilaCm: number | null;
  statusTd: StatusTd | null;
  tinggiFundusCm: number | null;
  djj: number | null;
}

export interface DummyImmunizationRecord {
  recordId: string;
  jenisVaksin: string;
  beratBadanKg: number | null;
  tinggiBadanCm: number | null;
  lingkarKepalaCm: number | null;
  tanggalBerikutnyaYmd: string | null;
}

export interface DummyVaccineDose {
  id: string;
  recordId: string;
  jenisVaksin: string;
  dosisKe: number | null;
}

export interface DummyKbRecord {
  recordId: string;
  metode: string;
  statusAkseptor: StatusAkseptor;
  sistolik: number | null;
  diastolik: number | null;
  beratBadanKg: number | null;
  tanggalKembaliYmd: string | null;
  hphtTerakhirYmd: string | null;
  dipastikanTidakHamil: boolean;
}

export interface DummyGeneralExamRecord {
  recordId: string;
  sistolik: number | null;
  diastolik: number | null;
  suhuC: number | null;
  nadi: number | null;
  napas: number | null;
  beratBadanKg: number | null;
  diagnosis: string;
}

export interface DummyRecordMedicine {
  id: string;
  recordId: string;
  medicineId: string | null;
  jumlahKeluar: number | null;
  namaObat: string;
  jumlah: string;
  aturanPakai: string;
}

export interface DummyMedicalRecordRevision {
  id: string;
  recordId: string;
  diubahOlehId: string;
  diubahPada: Date;
  alasan: string;
  snapshotSebelum: SnapshotSebelumRecord;
}

export interface DummyAppointment {
  id: string;
  patientId: string;
  tanggalYmd: string;
  keluhan: string | null;
  status: StatusBooking;
  alasanTolak: string | null;
  jenis: JenisKunjungan;
  createdAt: Date;
}

export interface DummyDataset {
  todayYmd: string;
  patients: DummyPatient[];
  pregnancyHistories: DummyPregnancyHistory[];
  medicines: DummyMedicine[];
  stockBatches: DummyStockBatch[];
  stockMovements: DummyStockMovement[];
  medicalRecords: DummyMedicalRecord[];
  ancRecords: DummyAncRecord[];
  immunizationRecords: DummyImmunizationRecord[];
  vaccineDoses: DummyVaccineDose[];
  kbRecords: DummyKbRecord[];
  generalExamRecords: DummyGeneralExamRecord[];
  recordMedicines: DummyRecordMedicine[];
  revisions: DummyMedicalRecordRevision[];
  appointments: DummyAppointment[];
}

export interface ConsistencyCheckItem {
  nama: string;
  lulus: boolean;
  detail: string;
}

export interface ConsistencyReport {
  semuaLulus: boolean;
  pemeriksaan: ConsistencyCheckItem[];
}
