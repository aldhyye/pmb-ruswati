import { describe, it, expect } from "vitest";
import {
  STATUS_TD_OPTIONS,
  STATUS_TD_LIST,
  formatStatusTd,
  getStatusTdKeterangan,
} from "../td";

describe("Status Imunisasi Td (src/lib/td.ts)", () => {
  describe("formatStatusTd - pemetaan label", () => {
    it("memetakan nilai enum database BELUM ke label T0", () => {
      expect(formatStatusTd("BELUM")).toBe("T0");
    });

    it("memetakan T0 ke label T0", () => {
      expect(formatStatusTd("T0")).toBe("T0");
    });

    it("memetakan nilai enum legacy TIDAK_TAHU ke label 'Tidak tercatat'", () => {
      expect(formatStatusTd("TIDAK_TAHU")).toBe("Tidak tercatat");
    });

    it("memetakan dosis T1 sampai T5 secara konsisten", () => {
      expect(formatStatusTd("T1")).toBe("T1");
      expect(formatStatusTd("T2")).toBe("T2");
      expect(formatStatusTd("T3")).toBe("T3");
      expect(formatStatusTd("T4")).toBe("T4");
      expect(formatStatusTd("T5")).toBe("T5");
    });

    it("mengembalikan '-' bila kode kosong, null, atau undefined", () => {
      expect(formatStatusTd(null)).toBe("-");
      expect(formatStatusTd(undefined)).toBe("-");
      expect(formatStatusTd("")).toBe("-");
    });
  });

  describe("getStatusTdKeterangan - baris keterangan dosis", () => {
    it("menampilkan keterangan T0 / BELUM: 'Belum pernah imunisasi Td. Belum ada perlindungan.'", () => {
      expect(getStatusTdKeterangan("BELUM")).toBe(
        "Belum pernah imunisasi Td. Belum ada perlindungan.",
      );
      expect(getStatusTdKeterangan("T0")).toBe(
        "Belum pernah imunisasi Td. Belum ada perlindungan.",
      );
    });

    it("menampilkan keterangan T1: 'Awal pembentukan kekebalan.'", () => {
      expect(getStatusTdKeterangan("T1")).toBe("Awal pembentukan kekebalan.");
    });

    it("menampilkan keterangan T2 dengan lama perlindungan dan selang minimal", () => {
      const ket = getStatusTdKeterangan("T2");
      expect(ket).toContain("3 tahun");
      expect(ket).toContain("4 minggu setelah T1");
    });

    it("menampilkan keterangan T3 dengan lama perlindungan dan selang minimal", () => {
      const ket = getStatusTdKeterangan("T3");
      expect(ket).toContain("5 tahun");
      expect(ket).toContain("6 bulan setelah T2");
    });

    it("menampilkan keterangan T4 dengan lama perlindungan dan selang minimal", () => {
      const ket = getStatusTdKeterangan("T4");
      expect(ket).toContain("10 tahun");
      expect(ket).toContain("1 tahun setelah T3");
    });

    it("menampilkan keterangan T5 dengan lama perlindungan seumur hidup dan selang minimal", () => {
      const ket = getStatusTdKeterangan("T5");
      expect(ket).toContain("seumur hidup");
      expect(ket).toContain("1 tahun setelah T4");
    });

    it("mengembalikan '-' jika tidak ada status yang dipilih", () => {
      expect(getStatusTdKeterangan(null)).toBe("-");
      expect(getStatusTdKeterangan(undefined)).toBe("-");
    });
  });

  describe("STATUS_TD_OPTIONS - pilihan SegmentedControl", () => {
    it("hanya memiliki enam pilihan: T0, T1, T2, T3, T4, T5", () => {
      expect(STATUS_TD_OPTIONS).toHaveLength(6);
      const labels = STATUS_TD_OPTIONS.map((opt) => opt.label);
      expect(labels).toEqual(["T0", "T1", "T2", "T3", "T4", "T5"]);
    });

    it("menggunakan nilai enum database BELUM untuk opsi T0", () => {
      const t0Option = STATUS_TD_OPTIONS.find((opt) => opt.label === "T0");
      expect(t0Option).toBeDefined();
      expect(t0Option?.value).toBe("BELUM");
    });

    it("tidak menawarkan pilihan 'Belum imunisasi' maupun 'Tidak tahu'", () => {
      const labels = STATUS_TD_OPTIONS.map((opt) => opt.label);
      expect(labels).not.toContain("Belum imunisasi");
      expect(labels).not.toContain("Tidak tahu");
      expect(labels).not.toContain("Tidak tercatat");

      const values = STATUS_TD_OPTIONS.map((opt) => opt.value);
      expect(values).not.toContain("TIDAK_TAHU");
    });
  });

  describe("STATUS_TD_LIST - kelengkapan data tabel Td", () => {
    it("memiliki entri T0 dan BELUM dengan label T0", () => {
      expect(STATUS_TD_LIST.BELUM.label).toBe("T0");
      expect(STATUS_TD_LIST.T0.label).toBe("T0");
    });

    it("memiliki entri TIDAK_TAHU dengan label 'Tidak tercatat'", () => {
      expect(STATUS_TD_LIST.TIDAK_TAHU.label).toBe("Tidak tercatat");
    });
  });
});
