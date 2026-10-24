import type { GeneralVisitInput, MedicineInput } from "@/lib/validation/umum";

export interface PatientUmumProps {
  id: string;
  nama: string;
  rmSeq: number;
  tanggalLahir: string;
  jenisKelamin: string;
}

export interface UmumFormProps {
  patient: PatientUmumProps;
}

export type { GeneralVisitInput, MedicineInput };
