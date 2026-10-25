import { describe, it, expect } from "vitest";
import { validasiDanBentukItemObat } from "../validasi-obat-input";
import type { ActiveMedicineOption } from "../types";

describe("validasiDanBentukItemObat", () => {
  const mockMed: ActiveMedicineOption = {
    id: "med-1",
    nama: "Paracetamol 500mg",
    satuan: "tablet",
    stokTersedia: 10,
    kedaluwarsaTerdekat: "2027-12-31",
    batasMinimum: 5,
  };

  it("gagal jika tidak ada obat yang dipilih dan nama custom kosong", () => {
    const res = validasiDanBentukItemObat({
      selectedMed: null,
      customNama: "",
      jumlah: "1",
      aturanPakai: "",
      existingItems: [],
      editingIndex: null,
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error).toContain("Pilih obat");
    }
  });

  it("berhasil membuat item obat dari inventaris stok", () => {
    const res = validasiDanBentukItemObat({
      selectedMed: mockMed,
      customNama: "",
      jumlah: "5",
      aturanPakai: "3x1 sehari",
      existingItems: [],
      editingIndex: null,
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.item.medicineId).toBe("med-1");
      expect(res.item.namaObat).toBe("Paracetamol 500mg");
      expect(res.item.jumlahKeluar).toBe(5);
      expect(res.item.jumlah).toBe("5 tablet");
      expect(res.item.aturanPakai).toBe("3x1 sehari");
    }
  });

  it("gagal jika jumlah obat stok bukan angka positif", () => {
    const res = validasiDanBentukItemObat({
      selectedMed: mockMed,
      customNama: "",
      jumlah: "0",
      aturanPakai: "",
      existingItems: [],
      editingIndex: null,
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error).toContain("angka minimal 1");
    }
  });

  it("gagal jika jumlah obat stok melebihi stok tersedia", () => {
    const res = validasiDanBentukItemObat({
      selectedMed: mockMed,
      customNama: "",
      jumlah: "15",
      aturanPakai: "",
      existingItems: [],
      editingIndex: null,
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error).toContain("melebihi stok");
    }
  });

  it("gagal jika obat stok sudah ada di daftar (duplikasi)", () => {
    const res = validasiDanBentukItemObat({
      selectedMed: mockMed,
      customNama: "",
      jumlah: "2",
      aturanPakai: "",
      existingItems: [
        {
          medicineId: "med-1",
          namaObat: "Paracetamol 500mg",
          jumlahKeluar: 2,
          jumlah: "2 tablet",
        },
      ],
      editingIndex: null,
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error).toContain("sudah ada di daftar");
    }
  });

  it("mengizinkan obat yang sama jika sedang dalam mode ubah (editingIndex)", () => {
    const res = validasiDanBentukItemObat({
      selectedMed: mockMed,
      customNama: "",
      jumlah: "3",
      aturanPakai: "",
      existingItems: [
        {
          medicineId: "med-1",
          namaObat: "Paracetamol 500mg",
          jumlahKeluar: 2,
          jumlah: "2 tablet",
        },
      ],
      editingIndex: 0,
    });
    expect(res.success).toBe(true);
  });

  it("berhasil membuat obat custom (tidak mengurangi stok)", () => {
    const res = validasiDanBentukItemObat({
      selectedMed: null,
      customNama: "Salep Kloramfenikol",
      jumlah: "1 tube",
      aturanPakai: "Oles 2x sehari",
      existingItems: [],
      editingIndex: null,
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.item.medicineId).toBeNull();
      expect(res.item.namaObat).toBe("Salep Kloramfenikol");
      expect(res.item.jumlahKeluar).toBeNull();
      expect(res.item.jumlah).toBe("1 tube");
    }
  });

  it("gagal jika obat custom tanpa jumlah", () => {
    const res = validasiDanBentukItemObat({
      selectedMed: null,
      customNama: "Salep Kloramfenikol",
      jumlah: "",
      aturanPakai: "",
      existingItems: [],
      editingIndex: null,
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error).toContain("Jumlah obat wajib diisi");
    }
  });
});
