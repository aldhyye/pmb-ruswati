export interface BookingInput {
  patientId: string;
  tanggal: string | Date;
  keluhan?: string | null;
}

export interface KetersediaanTanggalResult {
  tanggal: string;
  buka: boolean;
  sisa: number;
  kuota: number;
  terisi: number;
  alasanTutup?: string;
}
