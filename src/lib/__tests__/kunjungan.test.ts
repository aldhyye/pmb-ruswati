import { describe, it, expect } from "vitest";
import { buatRingkasanKunjungan } from "../kunjungan-summary";
import { JENIS_KUNJUNGAN_DENGAN_OBAT, isKunjunganDenganObat } from "../kunjungan-obat";

describe("buatRingkasanKunjungan", () => {
  it("menghasilkan ringkasan untuk ANC tanpa obat", () => {
    const summary = buatRingkasanKunjungan({
      jenis: "ANC",
      keluhan: "Mual ringan",
      anc: {
        usiaKehamilanMinggu: 24,
        sistolik: 110,
        diastolik: 70,
      },
    });
    expect(summary).toBe("UK 24 mgg • TD 110/70 • Mual ringan");
  });

  it("menghasilkan ringkasan untuk ANC dengan obat ('3 obat')", () => {
    const summary = buatRingkasanKunjungan({
      jenis: "ANC",
      keluhan: "Pusing dan lemas",
      anc: {
        usiaKehamilanMinggu: 28,
        sistolik: 100,
        diastolik: 65,
      },
      obat: [
        { namaObat: "Tablet Tambah Darah (Fe)" },
        { namaObat: "Kalsium Laktat" },
        { namaObat: "Vitamin C" },
      ],
    });
    expect(summary).toBe("UK 28 mgg • TD 100/65 • Pusing dan lemas • 3 obat");
  });

  it("menghasilkan ringkasan untuk Imunisasi dengan daftar dosis", () => {
    const summary = buatRingkasanKunjungan({
      jenis: "IMUNISASI",
      imunisasi: {
        doses: [
          { jenisVaksin: "DPT-HB-Hib", dosisKe: 1 },
          { jenisVaksin: "Polio Tetes", dosisKe: 2 },
        ],
      },
    });
    expect(summary).toBe("DPT-HB-Hib #1, Polio Tetes #2");
  });

  it("menghasilkan ringkasan untuk KB dengan metode dan status akseptor", () => {
    const summary = buatRingkasanKunjungan({
      jenis: "KB",
      kb: {
        metode: "Suntik 3 Bulan",
        statusAkseptor: "ULANGAN",
      },
    });
    expect(summary).toBe("KB Suntik 3 Bulan • ULANGAN");
  });

  it("menghasilkan ringkasan untuk Umum dengan diagnosis dan obat", () => {
    const summary = buatRingkasanKunjungan({
      jenis: "UMUM",
      keluhan: "Demam 2 hari",
      umum: {
        diagnosis: "Febris e.c. ISPA",
      },
      obat: [{ namaObat: "Paracetamol" }, { namaObat: "Ambroxol" }],
    });
    expect(summary).toBe("Febris e.c. ISPA • 2 obat");
  });

  it("menangani fallback default bila data relasi kosong", () => {
    const summary = buatRingkasanKunjungan({
      jenis: "UMUM",
      keluhan: "Pusing",
      tindakan: "Pemberian parasetamol",
    });
    expect(summary).toBe("Pusing");
  });
});

describe("JENIS_KUNJUNGAN_DENGAN_OBAT", () => {
  it("hanya mengaktifkan UMUM dan ANC, tidak mengaktifkan KB dan Imunisasi", () => {
    expect(JENIS_KUNJUNGAN_DENGAN_OBAT).toEqual(["UMUM", "ANC"]);
    expect(isKunjunganDenganObat("UMUM")).toBe(true);
    expect(isKunjunganDenganObat("ANC")).toBe(true);
    expect(isKunjunganDenganObat("KB")).toBe(false);
    expect(isKunjunganDenganObat("IMUNISASI")).toBe(false);
  });
});
