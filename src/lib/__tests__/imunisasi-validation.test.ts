import { describe, it, expect } from "vitest";
import { immunizationVisitSchema } from "../validation/imunisasi";
import { getTodayJakartaYmd } from "../pregnancy";

describe("Validasi Kunjungan Imunisasi", () => {
  const today = getTodayJakartaYmd();

  it("lolos bila ada minimal satu vaksin meskipun tanpa berat badan", () => {
    const res = immunizationVisitSchema.safeParse({
      tanggalKunjungan: today,
      tanggalLahirPasien: "2026-01-01",
      doses: [{ jenisVaksin: "BCG", dosisKe: 1 }],
    });
    expect(res.success).toBe(true);
  });

  it("lolos bila ada berat badan meskipun tanpa vaksin (kunjungan penimbangan)", () => {
    const res = immunizationVisitSchema.safeParse({
      tanggalKunjungan: today,
      tanggalLahirPasien: "2026-01-01",
      beratBadanKg: 5.5,
      doses: [],
    });
    expect(res.success).toBe(true);
  });

  it("ditolak bila tidak ada vaksin dan tidak ada berat badan dengan pesan Indonesia yang tepat", () => {
    const res = immunizationVisitSchema.safeParse({
      tanggalKunjungan: today,
      tanggalLahirPasien: "2026-01-01",
      doses: [],
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      const issue = res.error.issues.find((i) => i.path.includes("beratBadanKg"));
      expect(issue).toBeDefined();
      expect(issue?.message).toBe("Isi minimal satu vaksin atau berat badan.");
    }
  });

  it("ditolak bila vaksin dan dosis yang sama diduplikasi pada satu kunjungan", () => {
    const res = immunizationVisitSchema.safeParse({
      tanggalKunjungan: today,
      tanggalLahirPasien: "2026-01-01",
      doses: [
        { jenisVaksin: "DPT-HB-Hib", dosisKe: 1 },
        { jenisVaksin: "DPT-HB-Hib", dosisKe: 1 },
      ],
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.issues.some((i) => i.message.includes("sama sudah dicatat"))).toBe(true);
    }
  });

  it("ditolak bila tanggal kunjungan di masa depan", () => {
    const res = immunizationVisitSchema.safeParse({
      tanggalKunjungan: "2099-01-01",
      doses: [{ jenisVaksin: "BCG", dosisKe: 1 }],
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.issues.some((i) => i.message.includes("masa depan"))).toBe(true);
    }
  });

  it("ditolak bila tanggal kunjungan sebelum tanggal lahir pasien", () => {
    const res = immunizationVisitSchema.safeParse({
      tanggalKunjungan: "2026-01-01",
      tanggalLahirPasien: "2026-05-01",
      doses: [{ jenisVaksin: "BCG", dosisKe: 1 }],
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.issues.some((i) => i.message.includes("sebelum tanggal lahir"))).toBe(true);
    }
  });

  describe("Validasi Tanggal Imunisasi Berikutnya", () => {
    const tglKunjungan = "2026-06-10";

    it("+1 hari lolos", () => {
      const res = immunizationVisitSchema.safeParse({
        tanggalKunjungan: tglKunjungan,
        tanggalLahirPasien: "2026-01-01",
        tanggalBerikutnya: "2026-06-11",
        doses: [{ jenisVaksin: "BCG", dosisKe: 1 }],
      });
      expect(res.success).toBe(true);
    });

    it("+1 bulan lolos", () => {
      const res = immunizationVisitSchema.safeParse({
        tanggalKunjungan: tglKunjungan,
        tanggalLahirPasien: "2026-01-01",
        tanggalBerikutnya: "2026-07-10",
        doses: [{ jenisVaksin: "BCG", dosisKe: 1 }],
      });
      expect(res.success).toBe(true);
    });

    it("+1 tahun lolos", () => {
      const res = immunizationVisitSchema.safeParse({
        tanggalKunjungan: tglKunjungan,
        tanggalLahirPasien: "2026-01-01",
        tanggalBerikutnya: "2027-06-10",
        doses: [{ jenisVaksin: "BCG", dosisKe: 1 }],
      });
      expect(res.success).toBe(true);
    });

    it("sama dengan tanggal kunjungan ditolak dengan pesan Indonesia", () => {
      const res = immunizationVisitSchema.safeParse({
        tanggalKunjungan: tglKunjungan,
        tanggalLahirPasien: "2026-01-01",
        tanggalBerikutnya: tglKunjungan,
        doses: [{ jenisVaksin: "BCG", dosisKe: 1 }],
      });
      expect(res.success).toBe(false);
      if (!res.success) {
        const issue = res.error.issues.find((i) => i.path.includes("tanggalBerikutnya"));
        expect(issue?.message).toBe("Tanggal kunjungan berikutnya harus setelah tanggal kunjungan");
      }
    });

    it("sebelum tanggal kunjungan ditolak dengan pesan Indonesia", () => {
      const res = immunizationVisitSchema.safeParse({
        tanggalKunjungan: tglKunjungan,
        tanggalLahirPasien: "2026-01-01",
        tanggalBerikutnya: "2026-06-09",
        doses: [{ jenisVaksin: "BCG", dosisKe: 1 }],
      });
      expect(res.success).toBe(false);
      if (!res.success) {
        const issue = res.error.issues.find((i) => i.path.includes("tanggalBerikutnya"));
        expect(issue?.message).toBe("Tanggal kunjungan berikutnya harus setelah tanggal kunjungan");
      }
    });

    it("string kosong \"\" lolos (karena opsional)", () => {
      const res = immunizationVisitSchema.safeParse({
        tanggalKunjungan: tglKunjungan,
        tanggalLahirPasien: "2026-01-01",
        tanggalBerikutnya: "",
        doses: [{ jenisVaksin: "BCG", dosisKe: 1 }],
      });
      expect(res.success).toBe(true);
      if (res.success) {
        expect(res.data.tanggalBerikutnya).toBeUndefined();
      }
    });

    it("teks bukan tanggal (misal \"1 bulan\") ditolak dengan pesan Indonesia BUKAN \"Invalid input\"", () => {
      const res = immunizationVisitSchema.safeParse({
        tanggalKunjungan: tglKunjungan,
        tanggalLahirPasien: "2026-01-01",
        tanggalBerikutnya: "1 bulan",
        doses: [{ jenisVaksin: "BCG", dosisKe: 1 }],
      });
      expect(res.success).toBe(false);
      if (!res.success) {
        const issue = res.error.issues.find((i) => i.path.includes("tanggalBerikutnya"));
        expect(issue).toBeDefined();
        expect(issue?.message).toBe(
          "Pilih tanggal dari kalender atau tekan salah satu pintasan di bawah.",
        );
        expect(issue?.message).not.toContain("Invalid input");
      }
    });
  });
});
