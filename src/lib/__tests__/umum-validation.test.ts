import { describe, it, expect } from "vitest";
import { generalVisitSchema } from "../validation/umum";
import { getTodayJakartaYmd } from "../pregnancy";

describe("Validasi Kunjungan Pemeriksaan Umum", () => {
  const today = getTodayJakartaYmd();

  it("lolos dengan hanya keluhan utama", () => {
    const res = generalVisitSchema.safeParse({
      tanggalKunjungan: today,
      keluhan: "Demam dan batuk sejak 2 hari",
    });
    expect(res.success).toBe(true);
  });

  it("ditolak bila keluhan utama kosong", () => {
    const res = generalVisitSchema.safeParse({
      tanggalKunjungan: today,
      keluhan: "   ",
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.issues.some((i) => i.path.includes("keluhan"))).toBe(true);
    }
  });

  it("lolos dengan tanda vital lengkap, diagnosis, dan obat", () => {
    const res = generalVisitSchema.safeParse({
      tanggalKunjungan: today,
      keluhan: "Pusing dan lemas",
      sistolik: 110,
      diastolik: 70,
      suhuC: 36.8,
      nadi: 80,
      napas: 18,
      beratBadanKg: 58.5,
      diagnosis: "Hipotensi ringan",
      tindakan: "Pemberian cairan dan vitamin",
      medicines: [
        {
          namaObat: "Vitamin B Kompleks",
          jumlah: "10",
          satuan: "tablet",
          aturanPakai: "1x1 setelah makan",
        },
      ],
    });
    expect(res.success).toBe(true);
  });

  it("ditolak bila suhu di luar rentang 30-45", () => {
    const res = generalVisitSchema.safeParse({
      tanggalKunjungan: today,
      keluhan: "Demam tinggi",
      suhuC: 48,
    });
    expect(res.success).toBe(false);
  });

  it("ditolak bila sistolik lebih kecil dari diastolik", () => {
    const res = generalVisitSchema.safeParse({
      tanggalKunjungan: today,
      keluhan: "Pusing",
      sistolik: 70,
      diastolik: 90,
    });
    expect(res.success).toBe(false);
  });

  it("ditolak bila tanggal kunjungan masa depan", () => {
    const res = generalVisitSchema.safeParse({
      tanggalKunjungan: "2099-01-01",
      keluhan: "Flu",
    });
    expect(res.success).toBe(false);
  });

  it("menolak duplikat obat yang sama dari stok dalam satu kunjungan", () => {
    const medId = "123e4567-e89b-12d3-a456-426614174000";
    const res = generalVisitSchema.safeParse({
      tanggalKunjungan: today,
      keluhan: "Batuk",
      medicines: [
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
      ],
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(
        res.error.issues.some((i) =>
          i.message.includes("Obat ini sudah ada di baris lain"),
        ),
      ).toBe(true);
    }
  });

  it("menerima baris obat lain tanpa medicineId (tidak mengurangi stok)", () => {
    const res = generalVisitSchema.safeParse({
      tanggalKunjungan: today,
      keluhan: "Sakit kepala",
      medicines: [
        {
          medicineId: "123e4567-e89b-12d3-a456-426614174000",
          namaObat: "Paracetamol 500mg",
          jumlah: "10",
          satuan: "tablet",
          jumlahKeluar: 10,
          aturanPakai: "3x1",
        },
        {
          namaObat: "Obat Luar Racikan",
          jumlah: "1",
          satuan: "botol",
          aturanPakai: "Oles 2x sehari",
        },
      ],
    });
    expect(res.success).toBe(true);
  });
});
