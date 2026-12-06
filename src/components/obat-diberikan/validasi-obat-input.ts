import type { ActiveMedicineOption, PrescribedMedicineItem } from "./types";
import {
  hitungPenguranganStok,
  isValidJumlahFormat,
  normalisasiJumlahInput,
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

export interface IsianEditObat {
  selectedMed: ActiveMedicineOption | null;
  customNama: string;
  isCustom: boolean;
  satuan: string;
  jumlah: string;
  kurangiStokManual: string;
  aturanPakai: string;
}

export function ekstrakIsianEditObat(
  item: PrescribedMedicineItem,
  activeMedicines: ActiveMedicineOption[],
): IsianEditObat {
  if (item.medicineId) {
    const found = activeMedicines.find((m) => m.id === item.medicineId) || null;
    const itemSatuan = item.satuan || found?.satuan || "";
    const jmlOnly = item.jumlah?.replace(new RegExp(`\\s*${itemSatuan}$`, "i"), "").trim();
    return {
      selectedMed: found,
      customNama: "",
      isCustom: false,
      satuan: itemSatuan,
      jumlah: jmlOnly || "1",
      kurangiStokManual:
        item.jumlahKeluar !== null && item.jumlahKeluar !== undefined
          ? String(item.jumlahKeluar)
          : "",
      aturanPakai: item.aturanPakai || "",
    };
  }

  const itemSatuan = item.satuan || "";
  const jmlOnly = item.jumlah?.replace(new RegExp(`\\s*${itemSatuan}$`, "i"), "").trim();
  return {
    selectedMed: null,
    customNama: item.namaObat,
    isCustom: true,
    satuan: itemSatuan,
    jumlah: jmlOnly || "1",
    kurangiStokManual: "",
    aturanPakai: item.aturanPakai || "",
  };
}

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
      error: "Jumlah wajib diisi",
    };
  }

  if (!isValidJumlahFormat(trimmedJumlah)) {
    return {
      success: false,
      error: "Isi angka lebih dari 0.",
    };
  }

  const normalizedJumlah = normalisasiJumlahInput(trimmedJumlah);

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
    jumlahInput: normalizedJumlah,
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
      jumlah: normalizedJumlah,
      satuan: trimmedSatuan,
      aturanPakai: aturanPakai.trim() || undefined,
      jumlahKeluar: pengurangan.otomatis ? undefined : pengurangan.jumlahKeluar,
      jumlahKeluarLama: isSameMed ? oldUsage : undefined,
      satuanStok: selectedMed?.satuan,
      stokTersedia: selectedMed?.stokTersedia,
    },
  };
}
