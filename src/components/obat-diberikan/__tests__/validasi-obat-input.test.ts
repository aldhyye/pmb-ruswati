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

  const callValidasi = (overrides = {}) =>
    validasiDanBentukItemObat({
      selectedMed: mockMed,
      customNama: "",
      jumlah: "5",
      satuan: "tablet",
      aturanPakai: "3x1",
      existingItems: [],
      editingIndex: null,
      ...overrides,
    });

  it("gagal jika tidak ada obat yang dipilih dan nama custom kosong", () => {
    const res = callValidasi({ selectedMed: null, customNama: "" });
    expect(res.success).toBe(false);
    if (!res.success) expect(res.error).toContain("Pilih obat");
  });

  it("berhasil membuat item obat dari inventaris stok", () => {
    const res = callValidasi();
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.item.medicineId).toBe("med-1");
      expect(res.item.namaObat).toBe("Paracetamol 500mg");
      expect(res.item.jumlahKeluar).toBeUndefined();
      expect(res.item.jumlah).toBe("5");
      expect(res.item.satuan).toBe("tablet");
    }
  });

  it("gagal jika jumlah obat kosong atau bukan angka positif ('0', '00')", () => {
    const resKosong = callValidasi({ jumlah: "" });
    expect(resKosong.success).toBe(false);
    if (!resKosong.success) expect(resKosong.error).toBe("Jumlah wajib diisi");

    for (const invalid of ["0", "00"]) {
      const res = callValidasi({ jumlah: invalid });
      expect(res.success).toBe(false);
      if (!res.success) expect(res.error).toContain("Isi angka lebih dari 0.");
    }
  });

  it("menerima nol di depan ('09') dan menormalisasinya menjadi '9' tanpa butuh manual", () => {
    const res = callValidasi({ jumlah: "09" });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.item.jumlah).toBe("9");
      expect(res.item.jumlahKeluar).toBeUndefined();
    }
  });

  it("gagal jika jumlah obat stok melebihi stok tersedia", () => {
    const res = callValidasi({ jumlah: "15" });
    expect(res.success).toBe(false);
    if (!res.success) expect(res.error).toContain("Stok tidak mencukupi");
  });

  it("gagal jika obat stok duplikat kecuali mode edit", () => {
    const existing = [
      { medicineId: "med-1", namaObat: "Paracetamol 500mg", jumlahKeluar: 2, jumlah: "2", satuan: "tablet" },
    ];
    const resDup = callValidasi({ existingItems: existing });
    expect(resDup.success).toBe(false);

    const resEdit = callValidasi({ existingItems: existing, editingIndex: 0 });
    expect(resEdit.success).toBe(true);
  });

  it("berhasil membuat obat custom dan validasi satuan", () => {
    const resSuccess = callValidasi({
      selectedMed: null,
      customNama: "Salep Kloramfenikol",
      jumlah: "1",
      satuan: "tube",
    });
    expect(resSuccess.success).toBe(true);
    if (resSuccess.success) {
      expect(resSuccess.item.medicineId).toBeNull();
      expect(resSuccess.item.jumlah).toBe("1");
      expect(resSuccess.item.satuan).toBe("tube");
    }

    const resNoUnit = callValidasi({ selectedMed: null, customNama: "Salep Kulit", satuan: "" });
    expect(resNoUnit.success).toBe(false);
    if (!resNoUnit.success) expect(resNoUnit.error).toContain("Satuan obat wajib diisi");
  });

  it("membutuhkan isian manual bila satuan berbeda atau jumlah pecahan", () => {
    const medStrip: ActiveMedicineOption = {
      id: "med-strip",
      nama: "Amoxicillin",
      satuan: "strip",
      stokTersedia: 5,
      kedaluwarsaTerdekat: "2027-01-01",
      batasMinimum: 1,
    };

    // Beda satuan tanpa manual -> gagal
    const resTanpa = callValidasi({ selectedMed: medStrip, jumlah: "10", satuan: "tablet" });
    expect(resTanpa.success).toBe(false);
    if (!resTanpa.success) expect(resTanpa.error).toContain("Kurangi stok (strip) wajib diisi");

    // Beda satuan dengan manual -> sukses
    const resDengan = callValidasi({
      selectedMed: medStrip,
      jumlah: "10",
      satuan: "tablet",
      kurangiStokManual: "1",
    });
    expect(resDengan.success).toBe(true);
    if (resDengan.success) expect(resDengan.item.jumlahKeluar).toBe(1);

    // Pecahan 1/2 tablet -> butuh manual
    const resPecahan = callValidasi({ jumlah: "1/2", satuan: "tablet", kurangiStokManual: "1" });
    expect(resPecahan.success).toBe(true);
    if (resPecahan.success) expect(resPecahan.item.jumlahKeluar).toBe(1);

    // Manual 0 lolos
    const resNol = callValidasi({ jumlah: "1/2", satuan: "tablet", kurangiStokManual: "0" });
    expect(resNol.success).toBe(true);
    if (resNol.success) expect(resNol.item.jumlahKeluar).toBe(0);
  });
});
