import { describe, it, expect } from "vitest";
import {
  daftarSemuaLaporan,
  dapatkanLaporanDefinisi,
  daftarLaporanPerKategori,
} from "../registry";
import { toClientLaporanDefinisi } from "../types";

describe("Registry Laporan Bidan", () => {
  it("harus mendaftarkan tepat 9 jenis laporan yang diminta", () => {
    const list = daftarSemuaLaporan();
    expect(list.length).toBe(9);

    const ids = list.map((l) => l.id);
    expect(ids).toContain("kunjungan-bulanan");
    expect(ids).toContain("anc");
    expect(ids).toContain("imunisasi");
    expect(ids).toContain("kb");
    expect(ids).toContain("umum");
    expect(ids).toContain("stok-obat");
    expect(ids).toContain("mutasi-obat");
    expect(ids).toContain("pasien");
    expect(ids).toContain("janji");
  });

  it("setiap definisi laporan memiliki judul, deskripsi, kolom, dan fungsi ambilData", () => {
    const list = daftarSemuaLaporan();
    for (const def of list) {
      expect(def.id).toBeTruthy();
      expect(def.judul).toBeTruthy();
      expect(def.judulDokumen).toBeTruthy();
      expect(def.deskripsi).toBeTruthy();
      expect(def.columns.length).toBeGreaterThan(0);
      expect(typeof def.ambilData).toBe("function");
    }
  });

  it("dapatkanLaporanDefinisi mengembalikan definisi yang cocok atau undefined jika tidak ada", () => {
    expect(dapatkanLaporanDefinisi("anc")).toBeDefined();
    expect(dapatkanLaporanDefinisi("anc")?.judul).toContain("ANC");
    expect(dapatkanLaporanDefinisi("laporan-palsu")).toBeUndefined();
  });

  it("daftarLaporanPerKategori mengelompokkan laporan ke Pelayanan, Logistik, dan Administrasi", () => {
    const grouped = daftarLaporanPerKategori();
    expect(grouped.Pelayanan.length).toBe(5); // kunjungan, anc, imunisasi, kb, umum
    expect(grouped.Logistik.length).toBe(2); // stok-obat, mutasi-obat
    expect(grouped.Administrasi.length).toBe(2); // pasien, janji
  });

  it("toClientLaporanDefinisi menghasilkan objek yang bebas fungsi dan aman untuk Client Components (RSC)", () => {
    const list = daftarSemuaLaporan();
    for (const def of list) {
      const clientDef = toClientLaporanDefinisi(def);

      // Pastikan fungsi ambilData tidak ikut terbawa ke klien
      expect("ambilData" in clientDef).toBe(false);

      // Pastikan setiap kolom tidak memiliki fungsi getValue atau format
      for (const col of clientDef.columns) {
        expect("getValue" in col).toBe(false);
        expect("format" in col).toBe(false);
        expect(typeof col.id).toBe("string");
        expect(typeof col.header).toBe("string");
      }

      // Pastikan objek dapat diserialisasi JSON tanpa kehilangan kolom
      const json = JSON.stringify(clientDef);
      const parsed = JSON.parse(json);
      expect(parsed.id).toBe(def.id);
      expect(parsed.columns.length).toBe(def.columns.length);
    }
  });
});
