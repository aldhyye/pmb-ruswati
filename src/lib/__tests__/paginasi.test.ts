import { describe, it, expect } from "vitest";
import {
  parseHalaman,
  parseUkuran,
  hitungPaginasi,
  UKURAN_HALAMAN_BARIS,
  UKURAN_HALAMAN_KARTU,
  DEFAULT_UKURAN_HALAMAN,
  MAKS_UKURAN_HALAMAN,
} from "../paginasi";

describe("Konstanta Ukuran Halaman Bertingkat", () => {
  it("UKURAN_HALAMAN_BARIS adalah 10 untuk baris tipis <= 56px", () => {
    expect(UKURAN_HALAMAN_BARIS).toBe(10);
    expect(DEFAULT_UKURAN_HALAMAN).toBe(10);
  });

  it("UKURAN_HALAMAN_KARTU adalah 5 untuk baris tinggi", () => {
    expect(UKURAN_HALAMAN_KARTU).toBe(5);
  });
});

describe("parseHalaman", () => {
  it("mengembalikan angka bulat jika valid", () => {
    expect(parseHalaman(1)).toBe(1);
    expect(parseHalaman(5)).toBe(5);
    expect(parseHalaman("3")).toBe(3);
    expect(parseHalaman(" 12 ")).toBe(12);
  });

  it("mengembalikan 1 untuk nilai yang rusak, negatif, 0, atau kosong", () => {
    expect(parseHalaman(0)).toBe(1);
    expect(parseHalaman(-4)).toBe(1);
    expect(parseHalaman("abc")).toBe(1);
    expect(parseHalaman("")).toBe(1);
    expect(parseHalaman(null)).toBe(1);
    expect(parseHalaman(undefined)).toBe(1);
    expect(parseHalaman(NaN)).toBe(1);
  });
});

describe("parseUkuran", () => {
  it("menjepit ukuran maksimal ke 50 di server", () => {
    expect(parseUkuran(100)).toBe(MAKS_UKURAN_HALAMAN);
    expect(parseUkuran("999")).toBe(50);
  });

  it("menggunakan fallback UKURAN_HALAMAN_BARIS (10) bila tidak ada parameter", () => {
    expect(parseUkuran(undefined)).toBe(10);
    expect(parseUkuran(null)).toBe(10);
    expect(parseUkuran(0)).toBe(10);
    expect(parseUkuran(-5)).toBe(10);
    expect(parseUkuran("invalid")).toBe(10);
  });

  it("menggunakan fallback kustom UKURAN_HALAMAN_KARTU (5) bila ditentukan", () => {
    expect(parseUkuran(undefined, UKURAN_HALAMAN_KARTU)).toBe(5);
    expect(parseUkuran(null, UKURAN_HALAMAN_KARTU)).toBe(5);
    expect(parseUkuran("invalid", UKURAN_HALAMAN_KARTU)).toBe(5);
    expect(parseUkuran(20, UKURAN_HALAMAN_KARTU)).toBe(20);
  });
});

describe("hitungPaginasi", () => {
  it("menghitung paginasi normal dengan ukuran default baris 10", () => {
    const res = hitungPaginasi({ total: 47, halaman: 2 });
    expect(res).toEqual({
      halaman: 2,
      totalHalaman: 5,
      dari: 11,
      sampai: 20,
      skip: 10,
      take: 10,
      total: 47,
    });
  });

  it("menghitung paginasi kartu dengan ukuran 5", () => {
    const res = hitungPaginasi({
      total: 22,
      halaman: 2,
      ukuran: UKURAN_HALAMAN_KARTU,
    });
    expect(res).toEqual({
      halaman: 2,
      totalHalaman: 5,
      dari: 6,
      sampai: 10,
      skip: 5,
      take: 5,
      total: 22,
    });
  });

  it("menangani total 0 dengan benar", () => {
    const res = hitungPaginasi({ total: 0, halaman: 1 });
    expect(res).toEqual({
      halaman: 1,
      totalHalaman: 1,
      dari: 0,
      sampai: 0,
      skip: 0,
      take: 10,
      total: 0,
    });
  });

  it("menjepit halaman melebihi total ke total halaman", () => {
    const res = hitungPaginasi({ total: 15, halaman: 99 });
    expect(res.halaman).toBe(2);
    expect(res.dari).toBe(11);
    expect(res.sampai).toBe(15);
  });
});
