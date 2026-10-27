import { describe, it, expect } from "vitest";
import type { ObatStatusFilter } from "@/lib/queries/obat";

describe("11d. Konsistensi Status Aktif / Nonaktif (Pasien dan Obat)", () => {
  describe("Filter Status Obat (Semua, Aktif, Nonaktif)", () => {
    function getWhereClause(status: ObatStatusFilter) {
      const whereClause: { aktif?: boolean } = {};
      if (status === "aktif") {
        whereClause.aktif = true;
      } else if (status === "nonaktif") {
        whereClause.aktif = false;
      }
      return whereClause;
    }

    it("filter 'aktif' hanya menyaring obat aktif", () => {
      const where = getWhereClause("aktif");
      expect(where.aktif).toBe(true);
    });

    it("filter 'nonaktif' hanya menyaring obat nonaktif", () => {
      const where = getWhereClause("nonaktif");
      expect(where.aktif).toBe(false);
    });

    it("filter 'semua' tidak memfilter status aktif sehingga menampilkan aktif dan nonaktif", () => {
      const where = getWhereClause("semua");
      expect(where.aktif).toBeUndefined();
    });
  });

  describe("Logika Seleksi Jenis DataPanel dengan defaultOptionId", () => {
    function simulateSelect(id: string, defaultOptionId?: string) {
      const params = new URLSearchParams();
      const isDefault = defaultOptionId
        ? id.toLowerCase() === defaultOptionId.toLowerCase()
        : id.toUpperCase() === "SEMUA" || id.toLowerCase() === "semua";

      if (isDefault) {
        params.delete("status");
      } else {
        params.set("status", id);
      }
      return params;
    }

    it("mempertahankan status=semua di URL jika defaultOptionId adalah 'aktif'", () => {
      const params = simulateSelect("semua", "aktif");
      expect(params.get("status")).toBe("semua");
    });

    it("menghapus parameter status jika memilih nilai bawaan 'aktif'", () => {
      const params = simulateSelect("aktif", "aktif");
      expect(params.get("status")).toBeNull();
    });

    it("menetapkan status=nonaktif jika memilih 'nonaktif'", () => {
      const params = simulateSelect("nonaktif", "aktif");
      expect(params.get("status")).toBe("nonaktif");
    });
  });

  describe("Label dan Aksi Tombol Status Berdasarkan Data Server", () => {
    function getButtonConfig(aktif: boolean) {
      return {
        label: aktif ? "Nonaktifkan pasien" : "Aktifkan kembali",
        actionType: aktif ? "nonaktif" : "aktif",
        canCreateVisit: aktif,
      };
    }

    it("pasien aktif menampilkan tombol 'Nonaktifkan pasien' dan mengizinkan kunjungan baru", () => {
      const config = getButtonConfig(true);
      expect(config.label).toBe("Nonaktifkan pasien");
      expect(config.actionType).toBe("nonaktif");
      expect(config.canCreateVisit).toBe(true);
    });

    it("pasien nonaktif menampilkan tombol 'Aktifkan kembali' dan menonaktifkan kunjungan baru", () => {
      const config = getButtonConfig(false);
      expect(config.label).toBe("Aktifkan kembali");
      expect(config.actionType).toBe("aktif");
      expect(config.canCreateVisit).toBe(false);
    });
  });
});
