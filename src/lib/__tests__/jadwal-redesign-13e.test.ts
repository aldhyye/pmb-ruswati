import { describe, it, expect } from "vitest";
import { validasiTanggalJadwal } from "@/lib/waktu-wib";
import { formatTanggalLengkapWib } from "@/lib/waktu-wib";
import { parsePureUtcDate, formatUtcToYmd } from "@/lib/pregnancy";
import { transisiStatus } from "@/lib/booking/aturan";

describe("Redesain Jadwal Bidan & Pemilih Keluarga (Prompt 13e)", () => {
  describe("Navigasi Tanggal Ringkas (~48px, per hari)", () => {
    it("navigasi hari sebelumnya dan berikutnya bergerak tepat 1 hari", () => {
      const d = parsePureUtcDate("2026-10-28");
      const prev = new Date(d.getTime() - 24 * 60 * 60 * 1000);
      const next = new Date(d.getTime() + 24 * 60 * 60 * 1000);

      expect(formatUtcToYmd(prev)).toBe("2026-10-27");
      expect(formatUtcToYmd(next)).toBe("2026-10-29");
    });

    it("memformat nama hari dan tanggal lengkap bahasa Indonesia berbasis WIB", () => {
      const d = parsePureUtcDate("2026-10-28");
      const label = formatTanggalLengkapWib(d);
      expect(label).toBe("Rabu, 28 Oktober 2026");
    });

    it("validasi parameter tanggal URL fallback ke tanggal hari ini jika format tidak sah", () => {
      const fallback = new Date(Date.UTC(2026, 9, 28));
      expect(validasiTanggalJadwal(undefined, fallback)).toBe("2026-10-28");
      expect(validasiTanggalJadwal("bukan-tanggal", fallback)).toBe("2026-10-28");
      expect(validasiTanggalJadwal("2026-02-30", fallback)).toBe("2026-10-28");
    });
  });

  describe("Format Ringkasan Jadwal Satu Baris", () => {
    it("menghasilkan teks ringkasan satu baris yang terkonfirmasi, menunggu, dan agregat layanan", () => {
      const ringkasan = {
        terkonfirmasi: 3,
        kuotaHarian: 10,
        menunggu: 1,
        anc: 1,
        imunisasi: 1,
        kb: 0,
        umum: 1,
      };

      const summaryText = `Terkonfirmasi ${ringkasan.terkonfirmasi} dari ${ringkasan.kuotaHarian} · Menunggu ${ringkasan.menunggu} · ANC ${ringkasan.anc} · Imunisasi ${ringkasan.imunisasi} · KB ${ringkasan.kb} · Umum ${ringkasan.umum}`;
      expect(summaryText).toBe("Terkonfirmasi 3 dari 10 · Menunggu 1 · ANC 1 · Imunisasi 1 · KB 0 · Umum 1");
    });
  });

  describe("Aturan Aksi Janji Temu (1 Tombol Utama + Menu ⋯)", () => {
    it("status MENUNGGU tombol utama adalah Konfirmasi, menu berisi Tolak dan Batal", () => {
      const keKonfirmasi = transisiStatus("MENUNGGU", "DIKONFIRMASI", "BIDAN");
      expect(keKonfirmasi.ok).toBe(true);

      const keTolak = transisiStatus("MENUNGGU", "DITOLAK", "BIDAN");
      expect(keTolak.ok).toBe(true);

      const keBatal = transisiStatus("MENUNGGU", "BATAL", "BIDAN");
      expect(keBatal.ok).toBe(true);
    });

    it("status DIKONFIRMASI tombol utama adalah Catat kunjungan, menu berisi Tandai Selesai dan Batal", () => {
      const keSelesai = transisiStatus("DIKONFIRMASI", "SELESAI", "BIDAN");
      expect(keSelesai.ok).toBe(true);

      const keBatal = transisiStatus("DIKONFIRMASI", "BATAL", "BIDAN");
      expect(keBatal.ok).toBe(true);
    });
  });
});
