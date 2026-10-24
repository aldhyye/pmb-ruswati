import { describe, it, expect } from "vitest";
import { hitungKartuStok } from "../kartu-stok";

describe("hitungKartuStok", () => {
  it("periode kosong: totalMasuk 0, totalKeluar 0, saldoAkhir = saldoAwal", () => {
    const result = hitungKartuStok([], 50);
    expect(result).toEqual({
      saldoAwal: 50,
      totalMasuk: 0,
      totalKeluar: 0,
      saldoAkhir: 50,
    });
  });

  it("hanya masuk: totalMasuk bertambah, totalKeluar 0", () => {
    const movements = [
      { tipe: "MASUK", jumlah: 100 },
      { tipe: "MASUK", jumlah: 50 },
    ];
    const result = hitungKartuStok(movements, 20);
    expect(result).toEqual({
      saldoAwal: 20,
      totalMasuk: 150,
      totalKeluar: 0,
      saldoAkhir: 170,
    });
  });

  it("campuran mutasi masuk dan keluar", () => {
    const movements = [
      { tipe: "MASUK", jumlah: 100 },
      { tipe: "KELUAR", jumlah: 30 },
      { tipe: "MASUK", jumlah: 20 },
      { tipe: "KELUAR", jumlah: 40 },
    ];
    const result = hitungKartuStok(movements, 10);
    expect(result).toEqual({
      saldoAwal: 10,
      totalMasuk: 120,
      totalKeluar: 70,
      saldoAkhir: 60,
    });
  });

  it("saldo awal dari pergerakan sebelum periode dihitung akurat", () => {
    // Misalnya sebelum periode ada masuk 200 dan keluar 80 -> saldoAwal = 120
    const movementsDalamPeriode = [
      { tipe: "KELUAR", jumlah: 25 },
      { tipe: "KELUAR", jumlah: 15 },
    ];
    const result = hitungKartuStok(movementsDalamPeriode, 120);
    expect(result).toEqual({
      saldoAwal: 120,
      totalMasuk: 0,
      totalKeluar: 40,
      saldoAkhir: 80,
    });
  });

  it("menangani saldo awal default 0", () => {
    const movements = [{ tipe: "MASUK", jumlah: 50 }];
    const result = hitungKartuStok(movements);
    expect(result).toEqual({
      saldoAwal: 0,
      totalMasuk: 50,
      totalKeluar: 0,
      saldoAkhir: 50,
    });
  });
});
