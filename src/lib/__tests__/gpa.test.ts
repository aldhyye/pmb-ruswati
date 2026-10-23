import { describe, it, expect } from "vitest";
import { hitungGpa, isSedangHamil } from "../gpa";

describe("hitungGpa", () => {
  it("menghitung [hidup, hidup, keguguran] + hamil -> G4 P2 A1", () => {
    const riwayat = [
      { hasil: "LAHIR_HIDUP" },
      { hasil: "LAHIR_HIDUP" },
      { hasil: "KEGUGURAN" },
    ];
    const res = hitungGpa(riwayat, true);
    expect(res).toEqual({
      g: 4,
      p: 2,
      a: 1,
      formatted: "G4 P2 A1",
    });
  });

  it("menghitung kosong + hamil -> G1 P0 A0", () => {
    const res = hitungGpa([], true);
    expect(res).toEqual({
      g: 1,
      p: 0,
      a: 0,
      formatted: "G1 P0 A0",
    });
  });

  it("menghitung kosong + tidak hamil -> G0 P0 A0", () => {
    const res = hitungGpa([], false);
    expect(res).toEqual({
      g: 0,
      p: 0,
      a: 0,
      formatted: "G0 P0 A0",
    });
  });

  it("menghitung [lahir mati] + tidak hamil -> G1 P1 A0", () => {
    const riwayat = [{ hasil: "LAHIR_MATI" }];
    const res = hitungGpa(riwayat, false);
    expect(res).toEqual({
      g: 1,
      p: 1,
      a: 0,
      formatted: "G1 P1 A0",
    });
  });

  it("menghitung [hidup kembar] -> G1 P1 A0 (kehamilan kembar dihitung satu)", () => {
    const riwayat = [{ hasil: "LAHIR_HIDUP", kembar: true }];
    const res = hitungGpa(riwayat, false);
    expect(res).toEqual({
      g: 1,
      p: 1,
      a: 0,
      formatted: "G1 P1 A0",
    });
  });
});

describe("isSedangHamil", () => {
  const refToday = "2026-10-24"; // threshold = 2026-10-10 (24 - 14)

  it("mengembalikan false jika lastHpl null atau undefined", () => {
    expect(isSedangHamil(null, refToday)).toBe(false);
    expect(isSedangHamil(undefined, refToday)).toBe(false);
  });

  it("mengembalikan true jika HPL tepat hari ini - 14 hari", () => {
    expect(isSedangHamil("2026-10-10", refToday)).toBe(true);
  });

  it("mengembalikan true jika HPL di masa depan", () => {
    expect(isSedangHamil("2026-11-15", refToday)).toBe(true);
    expect(isSedangHamil("2027-04-01", refToday)).toBe(true);
  });

  it("mengembalikan false jika HPL lebih lampau dari 14 hari yang lalu", () => {
    expect(isSedangHamil("2026-10-09", refToday)).toBe(false);
    expect(isSedangHamil("2026-05-01", refToday)).toBe(false);
  });
});
