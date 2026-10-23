import { describe, it, expect } from "vitest";
import {
  hitungHplNaegele,
  hitungUsiaKehamilan,
  formatUtcToYmd,
  formatUsiaKehamilan,
} from "../pregnancy";

describe("Logika Kehamilan PMB Ruswati (Rumus Naegele & Usia Kehamilan)", () => {
  describe("hitungHplNaegele", () => {
    it("menghitung HPL untuk HPHT 2026-01-15 -> 2026-10-22", () => {
      const hpl = hitungHplNaegele("2026-01-15");
      expect(formatUtcToYmd(hpl)).toBe("2026-10-22");
    });

    it("menghitung HPL untuk HPHT 2026-04-10 -> 2027-01-17", () => {
      const hpl = hitungHplNaegele("2026-04-10");
      expect(formatUtcToYmd(hpl)).toBe("2027-01-17");
    });

    it("menghitung HPL dengan limpahan hari untuk HPHT 2026-01-28 -> 2026-11-04", () => {
      const hpl = hitungHplNaegele("2026-01-28");
      expect(formatUtcToYmd(hpl)).toBe("2026-11-04");
    });

    it("menghitung HPL dengan limpahan hari untuk HPHT 2026-05-27 -> 2027-03-03", () => {
      const hpl = hitungHplNaegele("2026-05-27");
      expect(formatUtcToYmd(hpl)).toBe("2027-03-03");
    });

    it("menangani tahun kabisat (2024: Februari 29 hari)", () => {
      // 23 Feb 2024 + 7 hari = 1 Maret 2024 -> Maret <= 3 -> bulan 3 + 9 = 12 (Desember 2024)
      const hplKabisat = hitungHplNaegele("2024-02-23");
      expect(formatUtcToYmd(hplKabisat)).toBe("2024-12-01");

      // 29 Feb 2024 + 7 hari = 7 Maret 2024 -> 7 Desember 2024
      const hpl29Feb = hitungHplNaegele("2024-02-29");
      expect(formatUtcToYmd(hpl29Feb)).toBe("2024-12-07");
    });

    it("menangani tahun bukan kabisat (2023: Februari 28 hari)", () => {
      // 23 Feb 2023 + 7 hari = 2 Maret 2023 -> 2 Desember 2023
      const hplBukanKabisat = hitungHplNaegele("2023-02-23");
      expect(formatUtcToYmd(hplBukanKabisat)).toBe("2023-12-02");
    });

    it("menangani akhir bulan dan pergantian tahun", () => {
      // Akhir Maret: 31 Maret 2026 + 7 hari = 7 April 2026 (bulan 4 > 3 -> bulan 1 tahun 2027)
      const hplAkhirMaret = hitungHplNaegele("2026-03-31");
      expect(formatUtcToYmd(hplAkhirMaret)).toBe("2027-01-07");

      // Akhir tahun: 31 Desember 2026 + 7 hari = 7 Januari 2027 (bulan 1 <= 3 -> bulan 10 tahun 2027)
      const hplAkhirTahun = hitungHplNaegele("2026-12-31");
      expect(formatUtcToYmd(hplAkhirTahun)).toBe("2027-10-07");
    });
  });

  describe("hitungUsiaKehamilan", () => {
    it("menghitung usia kehamilan HPHT 2026-01-15 dan kunjungan 2026-03-12 -> 8 minggu 0 hari", () => {
      const usia = hitungUsiaKehamilan("2026-01-15", "2026-03-12");
      expect(usia).toEqual({ minggu: 8, hari: 0 });
      expect(formatUsiaKehamilan(usia)).toBe("8 minggu 0 hari");
    });

    it("menghitung usia kehamilan dengan sisa hari", () => {
      const usia = hitungUsiaKehamilan("2026-01-15", "2026-03-15");
      expect(usia).toEqual({ minggu: 8, hari: 3 });
      expect(formatUsiaKehamilan(usia)).toBe("8 minggu 3 hari");
    });

    it("mengembalikan 0 minggu 0 hari jika tanggal kunjungan mendahului HPHT", () => {
      const usia = hitungUsiaKehamilan("2026-03-15", "2026-01-15");
      expect(usia).toEqual({ minggu: 0, hari: 0 });
    });
  });
});
