import type { ImmunizationVisitInput, VaccineDoseInput } from "@/lib/validation/imunisasi";

export interface LastGrowthRecord {
  tanggal: Date | string;
  beratBadanKg?: number | string | null;
  tinggiBadanCm?: number | string | null;
  lingkarKepalaCm?: number | string | null;
}

export interface PatientImunisasiProps {
  id: string;
  nama: string;
  rmSeq: number;
  tanggalLahir: string;
  namaOrangTua?: string | null;
}

export interface ImunisasiFormProps {
  patient: PatientImunisasiProps;
  lastGrowth?: LastGrowthRecord | null;
  mode?: "create" | "edit";
  recordId?: string;
  initialData?: Partial<ImmunizationVisitInput>;
  terakhirDiperbarui?: string;
}

export type { ImmunizationVisitInput, VaccineDoseInput };
