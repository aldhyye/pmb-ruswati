import { describe, it, expect } from "vitest";
import { buatRingkasanKunjungan } from "../kunjungan-summary";

describe("buatRingkasanKunjungan", () => {
  it("menghasilkan ringkasan untuk ANC dengan usia kehamilan dan TD", () => {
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

  it("menghasilkan ringkasan untuk Umum dengan diagnosis", () => {
    const summary = buatRingkasanKunjungan({
      jenis: "UMUM",
      keluhan: "Demam 2 hari",
      umum: {
        diagnosis: "Febris e.c. ISPA",
      },
    });
    expect(summary).toBe("Febris e.c. ISPA");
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
