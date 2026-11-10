import type { ActiveMedicineOption, PrescribedMedicineItem } from "./types";
import {
  hitungPenguranganStok,
  isValidJumlahFormat,
} from "@/lib/obat/pengurangan-stok";

export interface ValidasiObatParams {
  selectedMed: ActiveMedicineOption | null;
  customNama: string;
  jumlah: string;
  satuan?: string;
  kurangiStokManual?: string | number | null;
  aturanPakai: string;
  existingItems: PrescribedMedicineItem[];
  editingIndex: number | null;
}

export type ValidasiObatResult =
  | { success: true; item: PrescribedMedicineItem }
  | { success: false; error: string };

export function validasiDanBentukItemObat({
  selectedMed,
  customNama,
  jumlah,
  satuan,
  kurangiStokManual,
  aturanPakai,
  existingItems,
  editingIndex,
}: ValidasiObatParams): ValidasiObatResult {
  if (!selectedMed && !customNama.trim()) {
    return {
      success: false,
      error: "Pilih obat dari stok atau catat sebagai obat lain.",
    };
  }

  const trimmedNama = selectedMed ? selectedMed.nama : customNama.trim();
  const trimmedJumlah = jumlah.trim();
  const trimmedSatuan = (satuan !== undefined ? satuan : (selectedMed?.satuan ?? "")).trim();

  if (!trimmedJumlah) {
    return {
      success: false,
      error: "Jumlah obat wajib diisi.",
    };
  }

  if (!isValidJumlahFormat(trimmedJumlah)) {
    return {
      success: false,
      error: "Isi angka lebih dari 0.",
    };
  }

  if (!trimmedSatuan) {
    return {
      success: false,
      error: "Satuan obat wajib diisi.",
    };
  }

  if (trimmedSatuan.length > 20) {
    return {
      success: false,
      error: "Satuan obat maksimal 20 karakter.",
    };
  }

  if (selectedMed) {
    const isDup = existingItems.some(
      (it, idx) => idx !== editingIndex && it.medicineId === selectedMed.id,
    );
    if (isDup) {
      return {
        success: false,
        error: `Obat '${selectedMed.nama}' sudah ada di daftar.`,
      };
    }
  }

  const oldItem = editingIndex !== null ? existingItems[editingIndex] : null;
  const isSameMed = Boolean(
    oldItem && selectedMed && oldItem.medicineId === selectedMed.id,
  );
  const oldUsage = isSameMed
    ? (oldItem?.jumlahKeluarLama ?? oldItem?.jumlahKeluar ?? (Number(oldItem?.jumlah) || 0))
    : 0;
  const effectiveStok =
    selectedMed?.stokTersedia !== undefined
      ? selectedMed.stokTersedia + oldUsage
      : undefined;

  const pengurangan = hitungPenguranganStok({
    isCustom: !selectedMed,
    satuanStok: selectedMed?.satuan,
    stokTersedia: effectiveStok,
    jumlahInput: trimmedJumlah,
    satuanInput: trimmedSatuan,
    kurangiStokManual,
  });

  if (pengurangan.galat) {
    return {
      success: false,
      error: pengurangan.galat,
    };
  }

  return {
    success: true,
    item: {
      recordMedicineId: isSameMed ? (oldItem?.recordMedicineId || undefined) : undefined,
      medicineId: selectedMed ? selectedMed.id : null,
      namaObat: trimmedNama,
      jumlah: trimmedJumlah,
      satuan: trimmedSatuan,
      aturanPakai: aturanPakai.trim() || undefined,
      jumlahKeluar: pengurangan.otomatis ? undefined : pengurangan.jumlahKeluar,
      jumlahKeluarLama: isSameMed ? oldUsage : undefined,
      satuanStok: selectedMed?.satuan,
      stokTersedia: selectedMed?.stokTersedia,
    },
  };
}
