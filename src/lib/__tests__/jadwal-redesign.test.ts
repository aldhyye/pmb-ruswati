import { describe, it, expect } from "vitest";
import { hitungBatasMinggu, formatDayItem } from "@/lib/jadwal-minggu";
import { validasiTanggalJadwal } from "@/lib/waktu-wib";
import { transisiStatus } from "@/lib/booking/aturan";

describe("Redesain Jadwal Bidan (13b)", () => {
  describe("Perhitungan Batas Minggu (Senin s/d Minggu)", () => {
    it("menghitung batas minggu dengan benar saat tanggal adalah hari Rabu", () => {
      // 2026-10-28 adalah hari Rabu
      const res = hitungBatasMinggu("2026-10-28");
      expect(res.seninYmd).toBe("2026-10-26"); // Senin
      expect(res.mingguYmd).toBe("2026-11-01"); // Minggu
      expect(res.daftarHari.length).toBe(7);
      expect(res.daftarHari[0]).toBe("2026-10-26");
      expect(res.daftarHari[6]).toBe("2026-11-01");
      expect(res.prevMingguYmd).toBe("2026-10-19");
      expect(res.nextMingguYmd).toBe("2026-11-02");
      expect(res.labelRentangMinggu).toBe("26 Okt - 01 Nov 2026");
    });

    it("menghitung batas minggu dengan benar saat tanggal adalah hari Senin", () => {
      // 2026-10-26 adalah hari Senin
      const res = hitungBatasMinggu("2026-10-26");
      expect(res.seninYmd).toBe("2026-10-26");
      expect(res.mingguYmd).toBe("2026-11-01");
    });

    it("menghitung batas minggu dengan benar saat tanggal adalah hari Minggu", () => {
      // 2026-11-01 adalah hari Minggu
      const res = hitungBatasMinggu("2026-11-01");
      expect(res.seninYmd).toBe("2026-10-26");
      expect(res.mingguYmd).toBe("2026-11-01");
    });

    it("menangani pergantian tahun pada rentang minggu dengan aman", () => {
      // 2026-01-01 adalah hari Kamis
      const res = hitungBatasMinggu("2026-01-01");
      expect(res.seninYmd).toBe("2025-12-29");
      expect(res.mingguYmd).toBe("2026-01-04");
      expect(res.labelRentangMinggu).toBe("29 Des 2025 - 04 Jan 2026");
    });

    it("formatDayItem memformat nama hari dan penanda terpilih secara akurat", () => {
      const item = formatDayItem("2026-10-28", 2, "2026-10-28", "2026-10-28");
      expect(item.namaHari).toBe("Rab");
      expect(item.tanggalNo).toBe(28);
      expect(item.bulanSingkat).toBe("Okt");
      expect(item.isHariIni).toBe(true);
      expect(item.isTerpilih).toBe(true);
    });
  });

  describe("Tautan Beranda & Validasi Parameter Tanggal", () => {
    it("mempertahankan tanggal spesifik dari parameter URL beranda", () => {
      const valid = validasiTanggalJadwal("2026-10-29");
      expect(valid).toBe("2026-10-29");
    });

    it("mengembalikan hari ini jika parameter tanggal tidak valid", () => {
      const fallback = new Date(Date.UTC(2026, 9, 28, 0, 0, 0));
      const res = validasiTanggalJadwal("tanggal-acak", fallback);
      expect(res).toBe("2026-10-28");
    });

    it("menolak tanggal yang tidak sah secara kalender (mis. 2026-02-31)", () => {
      const fallback = new Date(Date.UTC(2026, 9, 28, 0, 0, 0));
      const res = validasiTanggalJadwal("2026-02-31", fallback);
      expect(res).toBe("2026-10-28");
    });
  });

  describe("Label Aksi per Status Sesuai transisiStatus", () => {
    it("status MENUNGGU mengizinkan transisi ke DIKONFIRMASI (Konfirmasi) dan DITOLAK (Tolak)", () => {
      const keKonfirmasi = transisiStatus("MENUNGGU", "DIKONFIRMASI", "BIDAN");
      expect(keKonfirmasi.ok).toBe(true);

      const keTolak = transisiStatus("MENUNGGU", "DITOLAK", "BIDAN");
      expect(keTolak.ok).toBe(true);

      const keBatal = transisiStatus("MENUNGGU", "BATAL", "BIDAN");
      expect(keBatal.ok).toBe(true);

      // Tidak boleh langsung selesai tanpa konfirmasi
      const keSelesai = transisiStatus("MENUNGGU", "SELESAI", "BIDAN");
      expect(keSelesai.ok).toBe(false);
    });

    it("status DIKONFIRMASI mengizinkan transisi ke SELESAI (Tandai selesai) dan BATAL", () => {
      const keSelesai = transisiStatus("DIKONFIRMASI", "SELESAI", "BIDAN");
      expect(keSelesai.ok).toBe(true);

      const keBatal = transisiStatus("DIKONFIRMASI", "BATAL", "BIDAN");
      expect(keBatal.ok).toBe(true);

      // Tidak boleh kembali ke menunggu
      const keMenunggu = transisiStatus("DIKONFIRMASI", "MENUNGGU", "BIDAN");
      expect(keMenunggu.ok).toBe(false);
    });

    it("status terminal (SELESAI, DITOLAK, BATAL) tidak dapat diubah lagi", () => {
      expect(transisiStatus("SELESAI", "MENUNGGU", "BIDAN").ok).toBe(false);
      expect(transisiStatus("DITOLAK", "DIKONFIRMASI", "BIDAN").ok).toBe(false);
      expect(transisiStatus("BATAL", "SELESAI", "BIDAN").ok).toBe(false);
    });
  });
});
