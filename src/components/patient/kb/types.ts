import type { KbVisitInput } from "@/lib/validation/kb";

export interface PatientKbProps {
  id: string;
  nama: string;
  rmSeq: number;
  tanggalLahir: string;
}

export interface KbFormProps {
  patient: PatientKbProps;
  mode?: "create" | "edit";
  recordId?: string;
  initialData?: Partial<KbVisitInput>;
  terakhirDiperbarui?: string;
}

export type { KbVisitInput };
