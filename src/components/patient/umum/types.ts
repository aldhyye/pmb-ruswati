import type { GeneralVisitInput, MedicineInput } from "@/lib/validation/umum";

export interface PatientUmumProps {
  id: string;
  nama: string;
  rmSeq: number;
  tanggalLahir: string;
  jenisKelamin: string;
}

export interface ActiveMedicineOption {
  id: string;
  nama: string;
  satuan: string;
  stokTersedia: number;
}

export interface UmumFormProps {
  patient: PatientUmumProps;
  activeMedicines?: ActiveMedicineOption[];
}

export type { GeneralVisitInput, MedicineInput };
