export class DataSudahBerubahError extends Error {
  constructor() {
    super("Data sudah berubah, muat ulang halaman sebelum menyimpan perubahan.");
    this.name = "DataSudahBerubahError";
  }
}

export interface EditVisitBaseParams {
  patientId: string;
  recordId: string;
  diubahOlehId: string;
  alasanKoreksi?: string | null;
  terakhirDiperbarui?: string | null;
}

