import type {
  HasilKehamilan,
  CaraPersalinan,
  PenolongPersalinan,
} from "@/lib/pregnancy-history-utils";
import type { PregnancyHistoryRecordItem } from "@/app/bidan/pasien/[id]/riwayat-kehamilan/actions";

export type PregnancyHistoryFormValues = {
  tahun: string;
  hasil: HasilKehamilan;
  usiaKehamilanMinggu?: string;
  kembar?: boolean;
  beratLahirGram?: string;
  caraPersalinan?: CaraPersalinan;
  penolong?: PenolongPersalinan;
  masalah?: string;
  tahunLahirPasien?: number;
};

export interface PregnancyHistoryDialogProps {
  isOpen: boolean;
  onClose: () => void;
  patientId: string;
  patientTahunLahir?: number;
  initialData?: PregnancyHistoryRecordItem | null;
  onSuccess?: (savedRecord: PregnancyHistoryRecordItem) => void;
  onSaveDraft?: (draftRecord: PregnancyHistoryRecordItem) => void;
}
