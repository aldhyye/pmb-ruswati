import type { ActiveMedicineOption, PrescribedMedicineItem } from "./types";

export interface ValidasiObatParams {
  selectedMed: ActiveMedicineOption | null;
  customNama: string;
  jumlah: string;
  satuan?: string;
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
  satuan = "",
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
        satuan: selectedMed.satuan,
        jumlah: `${n} ${selectedMed.satuan}`,
        aturanPakai: aturanPakai.trim() || undefined,
      },
    };
  }

  let trimmedJumlah = jumlah.trim();
  let trimmedSatuan = satuan.trim();

  if (!trimmedSatuan && trimmedJumlah.includes(" ")) {
    const parts = trimmedJumlah.split(/\s+/);
    if (parts.length >= 2) {
      trimmedJumlah = parts.slice(0, -1).join(" ");
      trimmedSatuan = parts[parts.length - 1];
    }
  }

  if (!trimmedJumlah) {
    return {
      success: false,
      error: "Jumlah obat wajib diisi.",
    };
  }

  if (!trimmedSatuan) {
    return {
      success: false,
      error: "Satuan obat wajib diisi untuk obat lain.",
    };
  }

  if (trimmedSatuan.length > 20) {
    return {
      success: false,
      error: "Satuan obat maksimal 20 karakter.",
    };
  }

  return {
    success: true,
    item: {
      medicineId: null,
      namaObat: customNama.trim(),
      jumlahKeluar: null,
      satuan: trimmedSatuan,
      jumlah: `${trimmedJumlah} ${trimmedSatuan}`,
      aturanPakai: aturanPakai.trim() || undefined,
    },
  };
}
