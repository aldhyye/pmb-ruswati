import type { ActiveMedicineOption, PrescribedMedicineItem } from "./types";

export interface ValidasiObatParams {
  selectedMed: ActiveMedicineOption | null;
  customNama: string;
  jumlah: string;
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

  if (selectedMed) {
    const n = parseInt(jumlah, 10);
    if (isNaN(n) || n <= 0) {
      return {
        success: false,
        error: "Jumlah obat harus berupa angka minimal 1.",
      };
    }

    if (n > selectedMed.stokTersedia) {
      return {
        success: false,
        error: `Jumlah melebihi stok tersedia (${selectedMed.stokTersedia} ${selectedMed.satuan}).`,
      };
    }

    const isDup = existingItems.some(
      (it, idx) => idx !== editingIndex && it.medicineId === selectedMed.id,
    );
    if (isDup) {
      return {
        success: false,
        error: `Obat '${selectedMed.nama}' sudah ada di daftar.`,
      };
    }

    return {
      success: true,
      item: {
        medicineId: selectedMed.id,
        namaObat: selectedMed.nama,
        jumlahKeluar: n,
        jumlah: `${n} ${selectedMed.satuan}`,
        aturanPakai: aturanPakai.trim() || undefined,
      },
    };
  }

  if (!jumlah.trim()) {
    return {
      success: false,
      error: "Jumlah obat wajib diisi.",
    };
  }

  return {
    success: true,
    item: {
      medicineId: null,
      namaObat: customNama.trim(),
      jumlahKeluar: null,
      jumlah: jumlah.trim(),
      aturanPakai: aturanPakai.trim() || undefined,
    },
  };
}
