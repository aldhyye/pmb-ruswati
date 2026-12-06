import type { JenisKunjungan } from "@/generated/prisma/client";

export interface BookingInput {
  patientId: string;
  jenis: JenisKunjungan;
  tanggal: string | Date;
  keluhan?: string | null;
}

export interface KetersediaanTanggalResult {
  tanggal: string;
  buka: boolean;
  daftarTunggu: boolean;
  sisa: number;
  sisaDaftarTunggu: number;
  kuota: number;
  terkonfirmasi: number;
  menunggu: number;
  alasanTutup?: string;
}
