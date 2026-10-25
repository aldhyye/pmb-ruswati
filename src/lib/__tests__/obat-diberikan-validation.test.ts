import { describe, it, expect } from "vitest";
import {
  prescribedMedicineItemSchema,
  prescribedMedicinesListSchema,
} from "../validation/obat-diberikan";

describe("Validasi Obat yang Diberikan", () => {
  it("daftar kosong lolos validasi", () => {
    const res = prescribedMedicinesListSchema.safeParse([]);
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data).toEqual([]);
    }
  });

  it("duplikat obat dari stok yang sama ditolak", () => {
    const medId = "med-uuid-123";
    const res = prescribedMedicinesListSchema.safeParse([
      {
        medicineId: medId,
        namaObat: "Paracetamol",
        jumlahKeluar: 10,
        jumlah: "10 tablet",
      },
      {
        medicineId: medId,
        namaObat: "Paracetamol",
        jumlahKeluar: 5,
        jumlah: "5 tablet",
      },
    ]);

    expect(res.success).toBe(false);
    if (!res.success) {
      const issue = res.error.issues.find((i) =>
        i.message.includes("Obat ini sudah ada di baris lain"),
      );
      expect(issue).toBeDefined();
    }
  });

  it("menolak jumlah 0, desimal, dan negatif pada obat stok", () => {
    const testCases = [0, 2.5, -4];

    for (const jumlah of testCases) {
      const res = prescribedMedicineItemSchema.safeParse({
        medicineId: "med-uuid-456",
        namaObat: "Amoxicillin",
        jumlahKeluar: jumlah,
      });

      expect(res.success).toBe(false);
    }
  });

  it("baris obat lain tanpa nama ditolak", () => {
    const res = prescribedMedicineItemSchema.safeParse({
      medicineId: null,
      namaObat: "   ",
      jumlah: "1 botol",
    });

    expect(res.success).toBe(false);
    if (!res.success) {
      const issue = res.error.issues.find((i) =>
        i.message.includes("Nama obat wajib diisi"),
      );
      expect(issue).toBeDefined();
    }
  });

  it("lolos untuk obat stok dan obat lain yang valid", () => {
    const res = prescribedMedicinesListSchema.safeParse([
      {
        medicineId: "med-1",
        namaObat: "Paracetamol 500mg",
        jumlahKeluar: 10,
        satuan: "tablet",
        jumlah: "10 tablet",
        aturanPakai: "3x1 sehari sesudah makan",
      },
      {
        medicineId: null,
        namaObat: "Obat Luar Herbal",
        jumlah: "1 botol",
        satuan: "botol",
        aturanPakai: "Oles 2x sehari",
      },
    ]);

    expect(res.success).toBe(true);
  });

  describe("Validasi Satuan Dinamis (Bukan Hanya Tablet)", () => {
    it("obat lain dengan satuan 'sirup', 'ml', 'tube' lolos", () => {
      const units = ["sirup", "ml", "tube"];
      for (const unit of units) {
        // Melalui properti satuan eksplisit
        const res1 = prescribedMedicineItemSchema.safeParse({
          medicineId: null,
          namaObat: `Obat Contoh (${unit})`,
          satuan: unit,
          jumlah: `2 ${unit}`,
        });
        expect(res1.success).toBe(true);

        // Melalui string jumlah terkomposisi
        const res2 = prescribedMedicineItemSchema.safeParse({
          medicineId: null,
          namaObat: `Obat Contoh (${unit})`,
          jumlah: `5 ${unit}`,
        });
        expect(res2.success).toBe(true);
      }
    });

    it("obat lain tanpa satuan ditolak", () => {
      const res = prescribedMedicineItemSchema.safeParse({
        medicineId: null,
        namaObat: "Salep Kulit",
        jumlah: "2", // hanya angka tanpa satuan
      });

      expect(res.success).toBe(false);
      if (!res.success) {
        const hasSatuanError = res.error.issues.some((i) =>
          i.message.toLowerCase().includes("satuan"),
        );
        expect(hasSatuanError).toBe(true);
      }
    });

    it("obat dari stok memakai satuan data obat (misal botol dan ml) dengan format '{n} {satuan}'", () => {
      // Kasus 1: Satuan "botol"
      const resBotol = prescribedMedicineItemSchema.safeParse({
        medicineId: "med-botol-1",
        namaObat: "Sirup Paracetamol",
        jumlahKeluar: 2,
        satuan: "botol",
        jumlah: "2 botol",
      });
      expect(resBotol.success).toBe(true);
      if (resBotol.success) {
        expect(resBotol.data.jumlah).toBe("2 botol");
        expect(resBotol.data.satuan).toBe("botol");
        expect(resBotol.data.jumlahKeluar).toBe(2);
      }

      // Kasus 2: Satuan "ml"
      const resMl = prescribedMedicineItemSchema.safeParse({
        medicineId: "med-ml-2",
        namaObat: "Alkohol 70%",
        jumlahKeluar: 100,
        satuan: "ml",
        jumlah: "100 ml",
      });
      expect(resMl.success).toBe(true);
      if (resMl.success) {
        expect(resMl.data.jumlah).toBe("100 ml");
        expect(resMl.data.satuan).toBe("ml");
        expect(resMl.data.jumlahKeluar).toBe(100);
      }
    });
  });
});
