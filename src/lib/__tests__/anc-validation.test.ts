import { describe, it, expect } from "vitest";
import { ancVisitSchema } from "../validation/anc";

describe("ancVisitSchema - Validasi lintas isian HPHT dan Tanggal Kunjungan", () => {
  const baseValidData = {
    tanggalKunjungan: "2026-10-24",
    hpht: "2026-05-01",
    sistolik: "120",
    diastolik: "80",
    beratBadanKg: "55",
    tinggiBadanCm: "160",
    lilaCm: "24",
    statusTd: "T2",
    tinggiFundusCm: "20",
    djj: "140",
    keluhan: "Tidak ada keluhan",
  };

  it("menolak bila HPHT sama persis dengan tanggal kunjungan", () => {
    const data = {
      ...baseValidData,
      tanggalKunjungan: "2026-10-24",
      hpht: "2026-10-24",
    };
    const res = ancVisitSchema.safeParse(data);
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.format().hpht?._errors).toContain(
        "HPHT harus sebelum tanggal kunjungan.",
      );
    }
  });

  it("lolos bila HPHT sehari sebelum tanggal kunjungan", () => {
    const data = {
      ...baseValidData,
      tanggalKunjungan: "2026-10-24",
      hpht: "2026-10-23", // 1 hari sebelum
    };
    const res = ancVisitSchema.safeParse(data);
    expect(res.success).toBe(true);
  });

  it("lolos bila HPHT tepat 300 hari sebelum tanggal kunjungan", () => {
    // 2026 bukan tahun kabisat (28 hari di Februari)
    // Dari 2025-12-28 ke 2026-10-24:
    // Dec: 31-28 = 3 hari
    // Jan: 31, Feb: 28, Mar: 31, Apr: 30, May: 31, Jun: 30, Jul: 31, Aug: 31, Sep: 30 = 273 hari
    // Oct: 24 hari
    // Total = 3 + 273 + 24 = 300 hari
    const data = {
      ...baseValidData,
      tanggalKunjungan: "2026-10-24",
      hpht: "2025-12-28",
    };
    const res = ancVisitSchema.safeParse(data);
    expect(res.success).toBe(true);
  });

  it("menolak bila HPHT 301 hari sebelum tanggal kunjungan", () => {
    // 301 hari sebelum 2026-10-24 adalah 2025-12-27
    const data = {
      ...baseValidData,
      tanggalKunjungan: "2026-10-24",
      hpht: "2025-12-27",
    };
    const res = ancVisitSchema.safeParse(data);
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.format().hpht?._errors).toContain(
        "HPHT tidak boleh lebih dari 300 hari sebelum tanggal kunjungan.",
      );
    }
  });

  it("menolak bila tanggal kunjungan di masa depan", () => {
    const data = {
      ...baseValidData,
      tanggalKunjungan: "2099-01-01",
      hpht: "2098-05-01",
    };
    const res = ancVisitSchema.safeParse(data);
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.format().tanggalKunjungan?._errors).toContain(
        "Tanggal kunjungan tidak boleh di masa depan.",
      );
    }
  });
});
