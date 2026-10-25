import { describe, it, expect } from "vitest";
import { cariObat, splitHighlightObat } from "../cari-obat";

describe("cariObat", () => {
  const dummyObat = [
    { id: "1", nama: "Amoxicillin 500 mg" },
    { id: "2", nama: "Asam Mefenamat" },
    { id: "3", nama: "Paracetamol 500 mg" },
    { id: "4", nama: "Paracetamol Sirup" },
    { id: "5", nama: "Vitamin B-Kompleks" },
    { id: "6", nama: "Tablet Tambah Darah (Fe)" },
    { id: "7", nama: "Ambroxol 30 mg" },
    { id: "8", nama: "Cefadroxil 500 mg" },
    { id: "9", nama: "Dexamethasone" },
    { id: "10", nama: "Antasida Doen" },
  ];

  it("awalan di atas 'mengandung' (prefix prioritised over substring)", () => {
    // "mefa" ada di "Asam Mefenamat" (mengandung), "Mefenamat..." (awalan)
    const daftar = [
      { id: "1", nama: "Kapsul Mefenamat" }, // mengandung
      { id: "2", nama: "Mefenamat 500 mg" }, // awalan
    ];
    const hasil = cariObat(daftar, "mef");
    expect(hasil[0].id).toBe("2");
    expect(hasil[1].id).toBe("1");
  });

  it("tidak membedakan huruf besar kecil (case-insensitive)", () => {
    const hasil1 = cariObat(dummyObat, "paracetamol");
    const hasil2 = cariObat(dummyObat, "PARACETAMOL");
    const hasil3 = cariObat(dummyObat, "pArAcEtAmOl");
    expect(hasil1).toEqual(hasil2);
    expect(hasil2).toEqual(hasil3);
    expect(hasil1.length).toBe(2);
  });

  it("mengabaikan spasi dan tanda hubung", () => {
    // "B-Kompleks" dicari dengan "bkompleks" atau "b kompleks"
    const hasil1 = cariObat(dummyObat, "bkompleks");
    expect(hasil1.length).toBe(1);
    expect(hasil1[0].nama).toBe("Vitamin B-Kompleks");

    const hasil2 = cariObat(dummyObat, "b kompleks");
    expect(hasil2.length).toBe(1);
    expect(hasil2[0].nama).toBe("Vitamin B-Kompleks");

    const hasil3 = cariObat(dummyObat, "b-kompleks");
    expect(hasil3.length).toBe(1);
  });

  it("tanpa hasil mengembalikan daftar kosong", () => {
    const hasil = cariObat(dummyObat, "xyz123tidakada");
    expect(hasil).toEqual([]);
  });

  it("urutan stabil dan abjad pada tingkat kecocokan yang sama", () => {
    // Keduanya berawalan "Am": Ambroxol vs Amoxicillin di urutan teratas
    const hasil = cariObat(dummyObat, "Am");
    expect(hasil[0].nama).toBe("Ambroxol 30 mg");
    expect(hasil[1].nama).toBe("Amoxicillin 500 mg");
  });

  it("maksimal 8 hasil dikembalikan untuk panel", () => {
    const banyakObat = Array.from({ length: 20 }, (_, i) => ({
      id: String(i + 1),
      nama: `Vitamin ABC ${i + 1}`,
    }));
    const hasil = cariObat(banyakObat, "Vitamin");
    expect(hasil.length).toBe(8);
  });

  it("tanpa ketikan mengembalikan daftar urut abjad", () => {
    const hasil = cariObat(dummyObat, "");
    expect(hasil.length).toBe(dummyObat.length);
    expect(hasil[0].nama).toBe("Ambroxol 30 mg");
  });
});

describe("splitHighlightObat", () => {
  it("menandai bagian yang cocok untuk ditebalkan tanpa merusak teks asli", () => {
    const parts = splitHighlightObat("Paracetamol 500 mg", "cetam");
    expect(parts).toEqual([
      { text: "Para", match: false },
      { text: "cetam", match: true },
      { text: "ol 500 mg", match: false },
    ]);
  });

  it("menangani query kosong", () => {
    const parts = splitHighlightObat("Paracetamol", "");
    expect(parts).toEqual([{ text: "Paracetamol", match: false }]);
  });
});
