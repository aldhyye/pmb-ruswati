import { describe, it, expect } from "vitest";
import {
  prescribedMedicineItemSchema,
  prescribedMedicinesListSchema,
  serialisasiDaftarObat,
  deserialisasiDaftarObat,
  petakanZodKeFieldErrors,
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
        jumlah: "10",
        satuan: "tablet",
        jumlahKeluar: 10,
      },
      {
        medicineId: medId,
        namaObat: "Paracetamol",
        jumlah: "5",
        satuan: "tablet",
        jumlahKeluar: 5,
      },
    ]);

    expect(res.success).toBe(false);
    if (!res.success) {
      const issue = res.error.issues.find((i) =>
        i.message.includes("sudah ada di baris lain"),
      );
      expect(issue).toBeDefined();
    }
  });

  it("menolak jumlah 0, negatif, atau teks bukan angka", () => {
    const invalidJumlah = ["0", "-1", "-2.5", "abc", ""];

    for (const j of invalidJumlah) {
      const res = prescribedMedicineItemSchema.safeParse({
        medicineId: null,
        namaObat: "Obat Bebas",
        jumlah: j,
        satuan: "tablet",
      });

      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.error.issues.some((i) => i.path.includes("jumlah"))).toBe(true);
      }
    }
  });

  it("baris obat lain tanpa nama ditolak", () => {
    const res = prescribedMedicineItemSchema.safeParse({
      medicineId: null,
      namaObat: "   ",
      jumlah: "1",
      satuan: "botol",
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
        jumlah: "10",
        satuan: "tablet",
        jumlahKeluar: 10,
        aturanPakai: "3x1 sehari sesudah makan",
      },
      {
        medicineId: null,
        namaObat: "Obat Luar Herbal",
        jumlah: "1",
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
        const res = prescribedMedicineItemSchema.safeParse({
          medicineId: null,
          namaObat: `Obat Contoh (${unit})`,
          jumlah: "2",
          satuan: unit,
        });
        expect(res.success).toBe(true);
      }
    });

    it("obat lain tanpa satuan ditolak", () => {
      const res = prescribedMedicineItemSchema.safeParse({
        medicineId: null,
        namaObat: "Salep Kulit",
        jumlah: "2",
        satuan: "",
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
        jumlah: "2",
        satuan: "botol",
        jumlahKeluar: 2,
        satuanStok: "botol",
        stokTersedia: 10,
      });
      expect(resBotol.success).toBe(true);

      // Kasus 2: Satuan "ml"
      const resMl = prescribedMedicineItemSchema.safeParse({
        medicineId: "med-ml-2",
        namaObat: "Alkohol 70%",
        jumlah: "100",
        satuan: "ml",
        jumlahKeluar: 100,
        satuanStok: "ml",
        stokTersedia: 200,
      });
      expect(resMl.success).toBe(true);
    });
  });

  describe("Serialisasi dan Deserialisasi Daftar Obat", () => {
    it("serialisasi dan deserialisasi bekerja bolak-balik dengan benar", () => {
      const items = [
        {
          medicineId: "med-1",
          namaObat: "Paracetamol",
          jumlah: "10",
          satuan: "tablet",
          jumlahKeluar: 10,
        },
      ];
      const serialized = serialisasiDaftarObat(items);
      expect(typeof serialized).toBe("string");
      const deserialized = deserialisasiDaftarObat(serialized);
      expect(deserialized).toEqual(items);
    });

    it("deserialisasi menangani nilai kosong atau format JSON rusak secara aman", () => {
      expect(deserialisasiDaftarObat(null)).toEqual([]);
      expect(deserialisasiDaftarObat("")).toEqual([]);
      expect(deserialisasiDaftarObat("   ")).toEqual([]);
      expect(deserialisasiDaftarObat("{ broken json")).toEqual([]);
      expect(deserialisasiDaftarObat({ notAnArray: true })).toEqual([]);
    });
  });

  describe("petakanZodKeFieldErrors", () => {
    it("mempertahankan path bersarang lengkap titik", () => {
      const parsed = prescribedMedicinesListSchema.safeParse([
        {
          medicineId: "med-1",
          namaObat: "",
          jumlah: "0",
          satuan: "",
        },
      ]);
      expect(parsed.success).toBe(false);
      if (!parsed.success) {
        const fieldErrors = petakanZodKeFieldErrors(parsed.error);
        expect(fieldErrors["0.namaObat"]).toBeDefined();
        expect(fieldErrors["0.jumlah"]).toBeDefined();
        expect(fieldErrors["0.satuan"]).toBeDefined();
      }
    });
  });
});

