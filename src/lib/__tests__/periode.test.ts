import { describe, it, expect } from "vitest";
import {
  parsePeriode,
  presetPeriode,
  bulanKe,
  rentangTanggalMurni,
  batasHariWib,
  isValidYmd,
} from "../periode";

describe("isValidYmd", () => {
  it("memvalidasi format YYYY-MM-DD kalender", () => {
    expect(isValidYmd("2026-10-25")).toBe(true);
    expect(isValidYmd("2024-02-29")).toBe(true); // kabisat
    expect(isValidYmd("2025-02-29")).toBe(false); // bukan kabisat
    expect(isValidYmd("2026-13-01")).toBe(false);
    expect(isValidYmd("invalid")).toBe(false);
    expect(isValidYmd("")).toBe(false);
  });
});

describe("parsePeriode", () => {
  it("mem-parsing dari dan sampai yang valid", () => {
    const params = new URLSearchParams("dari=2026-10-01&sampai=2026-10-25");
    const res = parsePeriode(params);
    expect(res).toEqual({ dari: "2026-10-01", sampai: "2026-10-25" });
  });

  it("menolak bila dari > sampai dengan pesan galat", () => {
    const params = { dari: "2026-10-25", sampai: "2026-10-01" };
    const res = parsePeriode(params);
    expect(res.pesanGalat).toBe("Tanggal awal tidak boleh melebihi tanggal akhir");
    expect(res.dari).toBeUndefined();
    expect(res.sampai).toBeUndefined();
  });

  it("menolak format tanggal yang tidak valid", () => {
    const params = { dari: "2026-99-99", sampai: "2026-10-25" };
    const res = parsePeriode(params);
    expect(res.pesanGalat).toContain("tidak valid");
  });
});

describe("presetPeriode & bulanKe", () => {
  const hariIni = "2026-10-25";

  it("menghitung preset hari-ini", () => {
    expect(presetPeriode("hari-ini", hariIni)).toEqual({
      dari: "2026-10-25",
      sampai: "2026-10-25",
    });
  });

  it("menghitung preset 7-hari (7 hari inklusif)", () => {
    expect(presetPeriode("7-hari", hariIni)).toEqual({
      dari: "2026-10-19",
      sampai: "2026-10-25",
    });
  });

  it("menghitung preset 30-hari (30 hari inklusif)", () => {
    expect(presetPeriode("30-hari", hariIni)).toEqual({
      dari: "2026-09-26",
      sampai: "2026-10-25",
    });
  });

  it("menghitung preset bulan-ini", () => {
    expect(presetPeriode("bulan-ini", hariIni)).toEqual({
      dari: "2026-10-01",
      sampai: "2026-10-31",
    });
  });

  it("menghitung preset bulan-lalu", () => {
    expect(presetPeriode("bulan-lalu", hariIni)).toEqual({
      dari: "2026-09-01",
      sampai: "2026-09-30",
    });
  });

  it("menghitung pergantian tahun pada bulan-lalu saat Januari", () => {
    expect(presetPeriode("bulan-lalu", "2026-01-15")).toEqual({
      dari: "2025-12-01",
      sampai: "2025-12-31",
    });
  });

  it("menghitung preset tahun-ini", () => {
    expect(presetPeriode("tahun-ini", hariIni)).toEqual({
      dari: "2026-01-01",
      sampai: "2026-12-31",
    });
  });

  it("menghitung bulanKe dengan benar termasuk kabisat", () => {
    expect(bulanKe(2026, 2)).toEqual({ dari: "2026-02-01", sampai: "2026-02-28" });
    expect(bulanKe(2024, 2)).toEqual({ dari: "2024-02-01", sampai: "2024-02-29" });
  });
});

describe("rentangTanggalMurni (untuk MedicalRecord.tanggal)", () => {
  it("menghasilkan objek gte dan lte UTC murni", () => {
    const res = rentangTanggalMurni("2026-10-01", "2026-10-25");
    expect(res.gte?.toISOString()).toBe("2026-10-01T00:00:00.000Z");
    expect(res.lte?.toISOString()).toBe("2026-10-25T00:00:00.000Z");
  });
});

describe("batasHariWib (untuk waktu nyata StockMovement.createdAt)", () => {
  it("mengonversi 00:00 WIB ke 17:00 UTC hari sebelumnya dan awal hari berikutnya ke 17:00 UTC", () => {
    const batas = batasHariWib("2026-10-25", "2026-10-25");
    // 2026-10-25 00:00:00 WIB = 2026-10-24 17:00:00.000Z
    expect(batas.gte.toISOString()).toBe("2026-10-24T17:00:00.000Z");
    // 2026-10-26 00:00:00 WIB = 2026-10-25 17:00:00.000Z
    expect(batas.lt.toISOString()).toBe("2026-10-25T17:00:00.000Z");
  });

  it("menguji transaksi pukul 02:00 WIB 2026-10-25 (= 2026-10-24T19:00Z) masuk periode", () => {
    const batas = batasHariWib("2026-10-25", "2026-10-25");
    const txPukul02Wib = new Date("2026-10-24T19:00:00.000Z");
    expect(txPukul02Wib.getTime()).toBeGreaterThanOrEqual(batas.gte.getTime());
    expect(txPukul02Wib.getTime()).toBeLessThan(batas.lt.getTime());
  });

  it("menguji transaksi 23:59 WIB masuk hari yang sama", () => {
    const batas = batasHariWib("2026-10-25", "2026-10-25");
    // 23:59 WIB 2026-10-25 = 16:59 UTC 2026-10-25
    const txPukul2359Wib = new Date("2026-10-25T16:59:59.999Z");
    expect(txPukul2359Wib.getTime()).toBeGreaterThanOrEqual(batas.gte.getTime());
    expect(txPukul2359Wib.getTime()).toBeLessThan(batas.lt.getTime());
  });

  it("menguji transaksi 00:00 WIB hari berikutnya TIDAK masuk", () => {
    const batas = batasHariWib("2026-10-25", "2026-10-25");
    // 00:00 WIB 2026-10-26 = 17:00:00.000Z 2026-10-25
    const txPukul00WibBesok = new Date("2026-10-25T17:00:00.000Z");
    expect(txPukul00WibBesok.getTime() < batas.lt.getTime()).toBe(false);
  });
});
