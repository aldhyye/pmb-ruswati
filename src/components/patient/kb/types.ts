import type { KbVisitInput } from "@/lib/validation/kb";

export interface PatientKbProps {
  id: string;
  nama: string;
  rmSeq: number;
  tanggalLahir: string;
}

export interface KbFormProps {
  patient: PatientKbProps;
}

export type { KbVisitInput };
