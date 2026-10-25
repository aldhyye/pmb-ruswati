import { describe, it, expect } from "vitest";
import {
  kategoriUmur,
  rentangTahun,
  parseKategoriUmur,
  DAFTAR_KATEGORI_UMUR,
} from "../kategori-umur";

describe("kategoriUmur (Logika Batas Kategori Usia Pasien)", () => {
  it("4 tahun 11 bulan 29 hari adalah balita", () => {
    // Lahir 2020-01-01, tanggal acuan 2024-12-30 (4 tahun 11 bulan 29 hari)
    const kat = kategoriUmur("2020-01-01", "2024-12-30");
    expect(kat).toBe("balita");
  });

  it("tepat 5 tahun adalah anak-anak", () => {
    // Lahir 2020-01-01, tepat pada ulang tahun ke-5 (2025-01-01)
    const kat = kategoriUmur("2020-01-01", "2025-01-01");
    expect(kat).toBe("anak");
  });

  it("11 tahun 364 hari adalah anak-anak", () => {
    // Lahir 2013-01-01, tanggal acuan 2024-12-31 (11 tahun 11 bulan 30 hari / 364 hari)
    const kat = kategoriUmur("2013-01-01", "2024-12-31");
    expect(kat).toBe("anak");
  });

  it("tepat 12 tahun adalah remaja", () => {
    // Lahir 2013-01-01, tepat ulang tahun ke-12 (2025-01-01)
    const kat = kategoriUmur("2013-01-01", "2025-01-01");
    expect(kat).toBe("remaja");
  });

  it("17 tahun 364 hari adalah remaja", () => {
    // Lahir 2007-01-01, tanggal acuan 2024-12-31
    const kat = kategoriUmur("2007-01-01", "2024-12-31");
    expect(kat).toBe("remaja");
  });

  it("tepat 18 tahun adalah dewasa", () => {
    // Lahir 2007-01-01, tepat ulang tahun ke-18 (2025-01-01)
    const kat = kategoriUmur("2007-01-01", "2025-01-01");
    expect(kat).toBe("dewasa");
  });

  it("59 tahun 364 hari adalah dewasa", () => {
    // Lahir 1965-01-01, tanggal acuan 2024-12-31
    const kat = kategoriUmur("1965-01-01", "2024-12-31");
    expect(kat).toBe("dewasa");
  });

  it("tepat 60 tahun adalah lansia", () => {
    // Lahir 1965-01-01, tepat ulang tahun ke-60 (2025-01-01)
    const kat = kategoriUmur("1965-01-01", "2025-01-01");
    expect(kat).toBe("lansia");
  });

  describe("Pasien lahir pada 29 Februari (Tahun Kabisat)", () => {
    const tanggalLahirKabisat = "2020-02-29";

    it("pada tahun biasa (2021-02-28, 1 tahun) tetap balita", () => {
      const kat = kategoriUmur(tanggalLahirKabisat, "2021-02-28");
      expect(kat).toBe("balita");
    });

    it("pada tahun kabisat berikutnya (2024-02-29, tepat 4 tahun) tetap balita", () => {
      const kat = kategoriUmur(tanggalLahirKabisat, "2024-02-29");
      expect(kat).toBe("balita");
    });

    it("satu hari sebelum 5 tahun (2025-02-27, 4 tahun 11 bulan 27 hari) adalah balita", () => {
      const kat = kategoriUmur(tanggalLahirKabisat, "2025-02-27");
      expect(kat).toBe("balita");
    });

    it("pada ulang tahun ke-5 di tahun biasa (2025-02-28, 5 tahun) menjadi anak-anak", () => {
      const kat = kategoriUmur(tanggalLahirKabisat, "2025-02-28");
      expect(kat).toBe("anak");
    });

    it("pada ulang tahun ke-12 di tahun kabisat (2032-02-29, 12 tahun) menjadi remaja", () => {
      const kat = kategoriUmur(tanggalLahirKabisat, "2032-02-29");
      expect(kat).toBe("remaja");
    });
  });

  describe("rentangTahun dan parseKategoriUmur", () => {
    it("mengembalikan rentang tahun yang tepat untuk setiap kategori", () => {
      expect(rentangTahun("balita")).toEqual({
        minTahun: 0,
        maxTahun: 4,
        label: "Balita (0-4 tahun)",
      });
      expect(rentangTahun("anak")).toEqual({
        minTahun: 5,
        maxTahun: 11,
        label: "Anak-anak (5-11 tahun)",
      });
      expect(rentangTahun("remaja")).toEqual({
        minTahun: 12,
        maxTahun: 17,
        label: "Remaja (12-17 tahun)",
      });
      expect(rentangTahun("dewasa")).toEqual({
        minTahun: 18,
        maxTahun: 59,
        label: "Dewasa (18-59 tahun)",
      });
      expect(rentangTahun("lansia")).toEqual({
        minTahun: 60,
        maxTahun: null,
        label: "Lansia (60 tahun ke atas)",
      });
    });

    it("parseKategoriUmur memvalidasi dan mengabaikan nilai tidak dikenal", () => {
      expect(parseKategoriUmur("balita")).toBe("balita");
      expect(parseKategoriUmur("ANAK")).toBe("anak");
      expect(parseKategoriUmur("  remaja  ")).toBe("remaja");
      expect(parseKategoriUmur("dewasa")).toBe("dewasa");
      expect(parseKategoriUmur("lansia")).toBe("lansia");
      expect(parseKategoriUmur("bayi")).toBeNull();
      expect(parseKategoriUmur("")).toBeNull();
      expect(parseKategoriUmur(undefined)).toBeNull();
    });

    it("DAFTAR_KATEGORI_UMUR memiliki 5 pilihan kategori umur", () => {
      expect(DAFTAR_KATEGORI_UMUR).toHaveLength(5);
    });
  });
});
