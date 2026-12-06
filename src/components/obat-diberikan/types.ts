import type { ActiveMedicineOption } from "@/lib/queries/obat-aktif";
import type { PrescribedMedicineItem } from "@/lib/validation/obat-diberikan";

export type { ActiveMedicineOption, PrescribedMedicineItem };

export interface PemilihObatProps {
  id?: string;
  value?: string; // nama obat atau ID
  selectedMedicineId?: string | null;
  activeMedicines: ActiveMedicineOption[];
  frequentMedicineIds?: string[];
  placeholder?: string;
  disabled?: boolean;
  inputRef?: React.RefObject<HTMLInputElement | null>;
  onSelectMedicine: (medicine: ActiveMedicineOption) => void;
  onConvertToCustom: (namaObat: string) => void;
  onClear?: () => void;
  onQueryChange?: (query: string) => void;
  resetSignal?: number;
}
