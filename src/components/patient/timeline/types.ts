export interface VaccineDoseItem {
  id?: string;
  jenisVaksin: string;
  dosisKe?: number | null;
}

export interface MedicineRecordItem {
  id?: string;
  medicineId?: string | null;
  namaObat: string;
  jumlah?: string | null;
  aturanPakai?: string | null;
  jumlahKeluar?: number | null;
  satuanStok?: string | null;
}

export interface TimelineRecordItem {
  id: string;
  patientId?: string;
  jenis: "ANC" | "IMUNISASI" | "KB" | "UMUM";
  tanggal: Date | string;
  keluhan?: string | null;
  tindakan?: string | null;
  catatan?: string | null;

  anc?: {
    hpht: Date | string;
    hpl: Date | string;
    usiaKehamilanMinggu: number;
    sistolik: number;
    diastolik: number;
    beratBadanKg: number | string | { toString(): string };
    tinggiBadanCm?: number | string | null;
    lilaCm?: number | string | null;
    statusTd?: string | null;
    tinggiFundusCm?: number | string | { toString(): string } | null;
    djj?: number | null;
  } | null;

  imunisasi?: {
    beratBadanKg?: number | string | null;
    tinggiBadanCm?: number | string | null;
    lingkarKepalaCm?: number | string | null;
    tanggalBerikutnya?: Date | string | null;
    doses: VaccineDoseItem[];
  } | null;

  kb?: {
    metode: string;
    statusAkseptor?: string | null;
    sistolik?: number | null;
    diastolik?: number | null;
    beratBadanKg?: number | string | null;
    tanggalKembali?: Date | string | null;
  } | null;

  umum?: {
    sistolik?: number | null;
    diastolik?: number | null;
    suhuC?: number | string | null;
    nadi?: number | null;
    napas?: number | null;
    beratBadanKg?: number | string | null;
    diagnosis?: string | null;
  } | null;

  obat?: MedicineRecordItem[];
}
