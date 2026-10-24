import { describe, it, expect } from "vitest";
import {
  parseHalaman,
  parseUkuran,
  hitungPaginasi,
  UKURAN_HALAMAN,
  DEFAULT_UKURAN_HALAMAN,
  MAKS_UKURAN_HALAMAN,
} from "../paginasi";

describe("UKURAN_HALAMAN", () => {
  it("konstanta standar ukuran halaman adalah 10", () => {
    expect(UKURAN_HALAMAN).toBe(10);
    expect(DEFAULT_UKURAN_HALAMAN).toBe(10);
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

  it("menggunakan fallback UKURAN_HALAMAN (10) bila tidak ada parameter", () => {
    expect(parseUkuran(undefined)).toBe(10);
    expect(parseUkuran(null)).toBe(10);
    expect(parseUkuran(0)).toBe(10);
    expect(parseUkuran(-5)).toBe(10);
    expect(parseUkuran("invalid")).toBe(10);
  });
});

describe("hitungPaginasi", () => {
  it("menghitung paginasi normal dengan ukuran default 10", () => {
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

  it("menjepit halaman bila melebihi totalHalaman", () => {
    const res = hitungPaginasi({ total: 25, halaman: 10 });
    expect(res.halaman).toBe(3);
    expect(res.totalHalaman).toBe(3);
    expect(res.dari).toBe(21);
    expect(res.sampai).toBe(25);
    expect(res.skip).toBe(20);
    expect(res.take).toBe(10);
  });

  it("menjepit halaman bila lebih kecil dari 1", () => {
    const res = hitungPaginasi({ total: 50, halaman: -2 });
    expect(res.halaman).toBe(1);
    expect(res.dari).toBe(1);
    expect(res.sampai).toBe(10);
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
});
