import { describe, it, expect } from "vitest";
import { kbVisitSchema } from "../validation/kb";
import { getTodayJakartaYmd } from "../pregnancy";

describe("Validasi Kunjungan KB", () => {
  const today = getTodayJakartaYmd();

  it("lolos untuk data kunjungan KB lengkap dan valid", () => {
    const res = kbVisitSchema.safeParse({
      tanggalKunjungan: today,
      statusAkseptor: "ULANG",
      metode: "Suntik 3 bulan",
      sistolik: 120,
      diastolik: 80,
      beratBadanKg: 55,
      tanggalKembali: "2027-01-16",
      keluhan: "Tidak ada keluhan",
      catatan: "Kondisi baik",
    });
    expect(res.success).toBe(true);
  });

  it("ditolak bila sistolik lebih kecil atau sama dengan diastolik", () => {
    const res = kbVisitSchema.safeParse({
      tanggalKunjungan: today,
      statusAkseptor: "ULANG",
      metode: "Pil",
      sistolik: 80,
      diastolik: 80,
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(
        res.error.issues.some((i) => i.message.includes("lebih besar dari diastolik")),
      ).toBe(true);
    }
  });

  it("ditolak bila sistolik diisi tetapi diastolik kosong", () => {
    const res = kbVisitSchema.safeParse({
      tanggalKunjungan: today,
      statusAkseptor: "BARU",
      metode: "Pil",
      sistolik: 120,
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(
        res.error.issues.some((i) => i.message.includes("Diastolik harus diisi")),
      ).toBe(true);
    }
  });

  it("ditolak bila berat badan di luar rentang 20-200 kg", () => {
    const resUnder = kbVisitSchema.safeParse({
      tanggalKunjungan: today,
      statusAkseptor: "BARU",
      metode: "Pil",
      beratBadanKg: 15,
    });
    expect(resUnder.success).toBe(false);

    const resOver = kbVisitSchema.safeParse({
      tanggalKunjungan: today,
      statusAkseptor: "BARU",
      metode: "Pil",
      beratBadanKg: 250,
    });
    expect(resOver.success).toBe(false);
  });

  it("ditolak bila tanggal kembali sebelum atau sama dengan tanggal kunjungan", () => {
    const res = kbVisitSchema.safeParse({
      tanggalKunjungan: "2026-10-24",
      statusAkseptor: "ULANG",
      metode: "Pil",
      tanggalKembali: "2026-10-24",
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(
        res.error.issues.some((i) =>
          i.message.includes("harus setelah tanggal kunjungan"),
        ),
      ).toBe(true);
    }
  });

  it("ditolak bila metode Lainnya tanpa teks nama metode", () => {
    const res = kbVisitSchema.safeParse({
      tanggalKunjungan: today,
      statusAkseptor: "BARU",
      metode: "Lainnya",
      metodeLainnya: "",
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(
        res.error.issues.some((i) =>
          i.message.includes("Tuliskan nama metode kontrasepsi"),
        ),
      ).toBe(true);
    }
  });
});
