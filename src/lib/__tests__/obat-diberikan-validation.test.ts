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
        aturanPakai: "3x1 sehari sesudah makan",
      },
      {
        medicineId: null,
        namaObat: "Obat Luar Herbal",
        jumlah: "1 botol",
        aturanPakai: "Oles 2x sehari",
      },
    ]);

    expect(res.success).toBe(true);
  });
});
