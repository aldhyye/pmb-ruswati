import { describe, it, expect } from "vitest";
import { normalisasiNamaObat, adalahNamaObatSama } from "../nama";

describe("normalisasiNamaObat & adalahNamaObatSama", () => {
  it("menghapus spasi di awal dan di akhir", () => {
    expect(normalisasiNamaObat("  Paracetamol  ")).toBe("Paracetamol");
  });

  it("mengubah spasi ganda dan multi-spasi menjadi satu spasi tunggal", () => {
    expect(normalisasiNamaObat("Amoxicillin   500   mg")).toBe("Amoxicillin 500 mg");
    expect(normalisasiNamaObat("Paracetamol\t\t500mg")).toBe("Paracetamol 500mg");
  });

  it("menangani string kosong atau falsy", () => {
    expect(normalisasiNamaObat("")).toBe("");
  });

  it("membandingkan nama obat tanpa membedakan huruf besar kecil (case-insensitive)", () => {
    expect(adalahNamaObatSama("Paracetamol", "paracetamol")).toBe(true);
    expect(adalahNamaObatSama("PARACETAMOL 500 MG", "paracetamol   500 mg")).toBe(true);
    expect(adalahNamaObatSama("Amoxicillin", "Paracetamol")).toBe(false);
  });

  it("mendeteksi konflik nama antara obat aktif vs nonaktif", () => {
    const listObat = [
      { id: "1", nama: "Paracetamol 500mg", aktif: false },
      { id: "2", nama: "Amoxicillin 500mg", aktif: true },
    ];

    const inputBaru = "  paracetamol   500MG ";
    const match = listObat.find((o) => adalahNamaObatSama(o.nama, inputBaru));

    expect(match).toBeDefined();
    expect(match?.aktif).toBe(false);

    if (match && !match.aktif) {
      const pesan = `Obat '${match.nama}' pernah dibuat dan sedang nonaktif.`;
      expect(pesan).toContain("sedang nonaktif");
    }

    const inputAktif = "amoxicillin 500mg";
    const matchAktif = listObat.find((o) => adalahNamaObatSama(o.nama, inputAktif));
    expect(matchAktif).toBeDefined();
    expect(matchAktif?.aktif).toBe(true);

    if (matchAktif && matchAktif.aktif) {
      const pesan = `Obat '${matchAktif.nama}' sudah ada.`;
      expect(pesan).toContain("sudah ada");
    }
  });
});
