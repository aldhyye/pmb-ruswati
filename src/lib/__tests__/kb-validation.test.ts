import { describe, it, expect } from "vitest";
import { kbVisitSchema } from "../validation/kb";
import { getTodayJakartaYmd } from "../pregnancy";

describe("Validasi Kunjungan KB", () => {
  const today = getTodayJakartaYmd();

  it("lolos untuk data kunjungan KB lengkap dan valid", () => {
    const res = kbVisitSchema.safeParse({
      tanggalKunjungan: today,
      statusAkseptor: "ULANG",
      hphtTerakhir: "2026-10-01",
      dipastikanTidakHamil: true,
      metode: "Suntik 3 bulan",
      sistolik: 120,
      diastolik: 80,
      beratBadanKg: 55,
      tanggalKembali: "2027-01-16",
      keluhan: "Tidak ada keluhan",
      catatan: "Kondisi baik",
    });
    expect(res.success).toBe(true);
  });

  describe("Validasi HPHT Terakhir & Kepastian Tidak Hamil", () => {
    it("HPHT setelah tanggal kunjungan ditolak", () => {
      const res = kbVisitSchema.safeParse({
        tanggalKunjungan: "2026-10-20",
        statusAkseptor: "BARU",
        hphtTerakhir: "2026-10-21",
        dipastikanTidakHamil: true,
        metode: "Pil",
      });
      expect(res.success).toBe(false);
      if (!res.success) {
        const issue = res.error.issues.find((i) => i.path.includes("hphtTerakhir"));
        expect(issue).toBeDefined();
        expect(issue?.message).toBe("HPHT tidak boleh setelah tanggal kunjungan");
      }
    });

    it("HPHT kosong lolos", () => {
      const res = kbVisitSchema.safeParse({
        tanggalKunjungan: "2026-10-20",
        statusAkseptor: "BARU",
        hphtTerakhir: "",
        dipastikanTidakHamil: true,
        metode: "Pil",
      });
      expect(res.success).toBe(true);
      if (res.success) {
        expect(res.data.hphtTerakhir).toBeUndefined();
      }
    });

    it("akseptor Baru tanpa centang ditolak", () => {
      const res = kbVisitSchema.safeParse({
        tanggalKunjungan: "2026-10-20",
        statusAkseptor: "BARU",
        dipastikanTidakHamil: false,
        metode: "Pil",
      });
      expect(res.success).toBe(false);
      if (!res.success) {
        const issue = res.error.issues.find((i) => i.path.includes("dipastikanTidakHamil"));
        expect(issue).toBeDefined();
        expect(issue?.message).toBe("Pastikan pasien tidak hamil sebelum menyimpan.");
      }
    });

    it("akseptor Ulang tanpa centang ditolak", () => {
      const res = kbVisitSchema.safeParse({
        tanggalKunjungan: "2026-10-20",
        statusAkseptor: "ULANG",
        dipastikanTidakHamil: false,
        metode: "Suntik 3 bulan",
      });
      expect(res.success).toBe(false);
      if (!res.success) {
        const issue = res.error.issues.find((i) => i.path.includes("dipastikanTidakHamil"));
        expect(issue?.message).toBe("Pastikan pasien tidak hamil sebelum menyimpan.");
      }
    });

    it("akseptor Ganti cara tanpa centang ditolak", () => {
      const res = kbVisitSchema.safeParse({
        tanggalKunjungan: "2026-10-20",
        statusAkseptor: "GANTI_CARA",
        dipastikanTidakHamil: false,
        metode: "Implan",
      });
      expect(res.success).toBe(false);
      if (!res.success) {
        const issue = res.error.issues.find((i) => i.path.includes("dipastikanTidakHamil"));
        expect(issue?.message).toBe("Pastikan pasien tidak hamil sebelum menyimpan.");
      }
    });

    it("Cabut tanpa centang lolos", () => {
      const res = kbVisitSchema.safeParse({
        tanggalKunjungan: "2026-10-20",
        statusAkseptor: "CABUT",
        dipastikanTidakHamil: false,
        metode: "Implan",
      });
      expect(res.success).toBe(true);
    });
  });

  describe("Validasi Tanda Vital & Jadwal Kembali", () => {
    it("ditolak bila sistolik lebih kecil atau sama dengan diastolik", () => {
      const res = kbVisitSchema.safeParse({
        tanggalKunjungan: today,
        statusAkseptor: "ULANG",
        dipastikanTidakHamil: true,
        metode: "Pil",
        sistolik: 80,
        diastolik: 80,
      });
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(
          res.error.issues.some((i) => i.message.includes("lebih besar dari diastolik")),
        ).toBe(true);
      }
    });

    it("ditolak bila sistolik diisi tetapi diastolik kosong", () => {
      const res = kbVisitSchema.safeParse({
        tanggalKunjungan: today,
        statusAkseptor: "BARU",
        dipastikanTidakHamil: true,
        metode: "Pil",
        sistolik: 120,
      });
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(
          res.error.issues.some((i) => i.message.includes("Diastolik harus diisi")),
        ).toBe(true);
      }
    });

    it("ditolak bila berat badan di luar rentang 20-200 kg", () => {
      const resUnder = kbVisitSchema.safeParse({
        tanggalKunjungan: today,
        statusAkseptor: "BARU",
        dipastikanTidakHamil: true,
        metode: "Pil",
        beratBadanKg: 15,
      });
      expect(resUnder.success).toBe(false);

      const resOver = kbVisitSchema.safeParse({
        tanggalKunjungan: today,
        statusAkseptor: "BARU",
        dipastikanTidakHamil: true,
        metode: "Pil",
        beratBadanKg: 250,
      });
      expect(resOver.success).toBe(false);
    });

    it("ditolak bila tanggal kembali sebelum atau sama dengan tanggal kunjungan", () => {
      const res = kbVisitSchema.safeParse({
        tanggalKunjungan: "2026-10-24",
        statusAkseptor: "ULANG",
        dipastikanTidakHamil: true,
        metode: "Pil",
        tanggalKembali: "2026-10-24",
      });
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(
          res.error.issues.some((i) =>
            i.message.includes("harus setelah tanggal kunjungan"),
          ),
        ).toBe(true);
      }
    });
  });

  describe("Validasi Khusus Status Akseptor CABUT", () => {
    it("Cabut+IUD lolos", () => {
      const res = kbVisitSchema.safeParse({
        tanggalKunjungan: today,
        statusAkseptor: "CABUT",
        metode: "IUD",
        dipastikanTidakHamil: false,
      });
      expect(res.success).toBe(true);
    });

    it("Cabut+Implan lolos", () => {
      const res = kbVisitSchema.safeParse({
        tanggalKunjungan: today,
        statusAkseptor: "CABUT",
        metode: "Implan",
        dipastikanTidakHamil: false,
      });
      expect(res.success).toBe(true);
    });

    it("Cabut+Suntik 3 bulan ditolak", () => {
      const res = kbVisitSchema.safeParse({
        tanggalKunjungan: today,
        statusAkseptor: "CABUT",
        metode: "Suntik 3 bulan",
        dipastikanTidakHamil: false,
      });
      expect(res.success).toBe(false);
      if (!res.success) {
        const issue = res.error.issues.find((i) => i.path.includes("metode"));
        expect(issue).toBeDefined();
        expect(issue?.message).toBe("Hanya IUD dan implan yang bisa dicabut.");
      }
    });

    it("Cabut+Pil ditolak", () => {
      const res = kbVisitSchema.safeParse({
        tanggalKunjungan: today,
        statusAkseptor: "CABUT",
        metode: "Pil",
        dipastikanTidakHamil: false,
      });
      expect(res.success).toBe(false);
      if (!res.success) {
        const issue = res.error.issues.find((i) => i.path.includes("metode"));
        expect(issue).toBeDefined();
        expect(issue?.message).toBe("Hanya IUD dan implan yang bisa dicabut.");
      }
    });

    it("Ganti cara+Suntik 1 bulan lolos", () => {
      const res = kbVisitSchema.safeParse({
        tanggalKunjungan: today,
        statusAkseptor: "GANTI_CARA",
        metode: "Suntik 1 bulan",
        dipastikanTidakHamil: true,
      });
      expect(res.success).toBe(true);
    });

    it("Cabut dengan tanggal kembali terisi dibersihkan di server", () => {
      const res = kbVisitSchema.safeParse({
        tanggalKunjungan: today,
        statusAkseptor: "CABUT",
        metode: "IUD",
        tanggalKembali: "2026-11-20",
        dipastikanTidakHamil: false,
      });
      expect(res.success).toBe(true);
      if (res.success) {
        expect(res.data.tanggalKembali).toBeUndefined();
      }
    });
  });
});

