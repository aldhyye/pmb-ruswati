import type { GeneralVisitInput, MedicineInput } from "@/lib/validation/umum";
import type { ActiveMedicineOption } from "@/components/obat-diberikan/types";

export interface PatientUmumProps {
  id: string;
  nama: string;
  rmSeq: number;
  tanggalLahir: string;
  jenisKelamin: string;
}

export type { ActiveMedicineOption };

export interface UmumFormProps {
  patient: PatientUmumProps;
  activeMedicines?: ActiveMedicineOption[];
  frequentMedicineIds?: string[];
  mode?: "create" | "edit";
  recordId?: string;
  initialData?: Partial<GeneralVisitInput>;
  terakhirDiperbarui?: string;
}

export type { GeneralVisitInput, MedicineInput };
