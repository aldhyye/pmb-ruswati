import { describe, it, expect } from "vitest";
import { hitungUsia, formatUsia } from "../usia";

describe("hitungUsia dan formatUsia", () => {
  it("lahir 2026-06-10 acuan 2026-08-13 -> 2 bulan 3 hari", () => {
    const res = hitungUsia("2026-06-10", "2026-08-13");
    expect(res).toEqual({
      tahun: 0,
      bulan: 2,
      hari: 3,
      totalBulan: 2,
    });
    expect(formatUsia(res)).toBe("2 bulan 3 hari");
  });

  it("lahir 2026-01-15 acuan 2026-01-20 -> 0 bulan 5 hari", () => {
    const res = hitungUsia("2026-01-15", "2026-01-20");
    expect(res).toEqual({
      tahun: 0,
      bulan: 0,
      hari: 5,
      totalBulan: 0,
    });
    expect(formatUsia(res)).toBe("0 bulan 5 hari");
  });

  it("lahir 2024-10-24 acuan 2026-10-24 -> 2 tahun 0 bulan", () => {
    const res = hitungUsia("2024-10-24", "2026-10-24");
    expect(res).toEqual({
      tahun: 2,
      bulan: 0,
      hari: 0,
      totalBulan: 24,
    });
    expect(formatUsia(res)).toBe("2 tahun 0 bulan");
  });

  describe("Kasus Akhir Bulan dan Tahun Kabisat", () => {
    it("akhir bulan Januari ke akhir Februari tahun kabisat (2024-01-31 ke 2024-02-29)", () => {
      const res = hitungUsia("2024-01-31", "2024-02-29");
      expect(res).toEqual({
        tahun: 0,
        bulan: 1,
        hari: 0,
        totalBulan: 1,
      });
      expect(formatUsia(res)).toBe("1 bulan 0 hari");
    });

    it("akhir bulan Januari ke awal Maret tahun kabisat (2024-01-31 ke 2024-03-01)", () => {
      const res = hitungUsia("2024-01-31", "2024-03-01");
      expect(res).toEqual({
        tahun: 0,
        bulan: 1,
        hari: 1,
        totalBulan: 1,
      });
      expect(formatUsia(res)).toBe("1 bulan 1 hari");
    });

    it("akhir bulan Januari ke akhir Februari tahun non-kabisat (2023-01-31 ke 2023-02-28)", () => {
      const res = hitungUsia("2023-01-31", "2023-02-28");
      expect(res).toEqual({
        tahun: 0,
        bulan: 1,
        hari: 0,
        totalBulan: 1,
      });
      expect(formatUsia(res)).toBe("1 bulan 0 hari");
    });

    it("lahir tanggal kabisat 2024-02-29 acuan 2025-02-28 (1 tahun kemudian)", () => {
      const res = hitungUsia("2024-02-29", "2025-02-28");
      expect(res).toEqual({
        tahun: 1,
        bulan: 0,
        hari: 0,
        totalBulan: 12,
      });
      // Di bawah 24 bulan diformat bulan dan hari
      expect(formatUsia(res)).toBe("12 bulan 0 hari");
    });

    it("lahir tanggal kabisat 2024-02-29 acuan 2028-02-29 (4 tahun kemudian / kabisat)", () => {
      const res = hitungUsia("2024-02-29", "2028-02-29");
      expect(res).toEqual({
        tahun: 4,
        bulan: 0,
        hari: 0,
        totalBulan: 48,
      });
      expect(formatUsia(res)).toBe("4 tahun 0 bulan");
    });
  });

  describe("Kasus Batas Tambahan", () => {
    it("tanggal acuan sebelum tanggal lahir mengembalikan 0", () => {
      const res = hitungUsia("2026-10-24", "2026-10-20");
      expect(res).toEqual({
        tahun: 0,
        bulan: 0,
        hari: 0,
        totalBulan: 0,
      });
    });

    it("usia 23 bulan 29 hari tetap berformat bulan dan hari", () => {
      // 2024-01-01 ke 2025-12-30 -> 23 bulan 29 hari
      const res = hitungUsia("2024-01-01", "2025-12-30");
      expect(res.totalBulan).toBe(23);
      expect(formatUsia(res)).toContain("23 bulan");
    });
  });
});
