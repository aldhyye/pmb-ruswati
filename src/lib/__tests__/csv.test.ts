import { describe, it, expect } from "vitest";
import { escapeCsvCell, generateKartuStokCsv, type KartuStokCsvRow } from "../csv";

describe("escapeCsvCell", () => {
  it("mengembalikan string kosong untuk null atau undefined", () => {
    expect(escapeCsvCell(null)).toBe("");
    expect(escapeCsvCell(undefined)).toBe("");
  });

  it("mencegah injeksi formula dengan menambahkan awalan petik tunggal", () => {
    expect(escapeCsvCell("=SUM(A1:A10)")).toBe("'=SUM(A1:A10)");
    expect(escapeCsvCell("+12345")).toBe("'+12345");
    expect(escapeCsvCell("-100")).toBe("'-100");
    expect(escapeCsvCell("@username")).toBe("'@username");
  });

  it("meng-escape nilai yang mengandung koma atau kutip ganda", () => {
    expect(escapeCsvCell("Paracetamol, 500mg")).toBe('"Paracetamol, 500mg"');
    expect(escapeCsvCell('Kotak "A"')).toBe('"Kotak ""A"""');
  });

  it("meng-escape nilai yang mengandung baris baru", () => {
    expect(escapeCsvCell("Baris 1\nBaris 2")).toBe('"Baris 1\nBaris 2"');
  });

  it("menggabungkan proteksi injeksi dan escape pemisah", () => {
    expect(escapeCsvCell('=HYPERLINK("http://evil.com","Click")')).toBe(
      `"'=HYPERLINK(""http://evil.com"",""Click"")"`,
    );
  });
});

describe("generateKartuStokCsv", () => {
  it("menghasilkan CSV dengan UTF-8 BOM dan header yang benar", () => {
    const rows: KartuStokCsvRow[] = [
      {
        tanggalWib: "2026-10-24",
        jamWib: "10:30",
        obat: "Amoxicillin 500mg",
        kedaluwarsaBatch: "2027-05-01",
        tipe: "MASUK",
        alasan: "Pembelian",
        jumlah: 100,
        catatan: "Faktur #123, kondisi baik",
      },
      {
        tanggalWib: "2026-10-24",
        jamWib: "14:15",
        obat: "Amoxicillin 500mg",
        kedaluwarsaBatch: "2027-05-01",
        tipe: "KELUAR",
        alasan: "Resep Pasien",
        jumlah: 10,
        catatan: "=DANGEROUS()",
      },
    ];

    const csv = generateKartuStokCsv(rows);

    // Memiliki UTF-8 BOM
    expect(csv.startsWith("\uFEFF")).toBe(true);

    // Header sesuai spesifikasi
    expect(csv).toContain(
      "tanggal WIB,jam WIB,obat,kedaluwarsa batch,tipe,alasan,jumlah,catatan",
    );

    // Koma dalam catatan di-escape
    expect(csv).toContain('"Faktur #123, kondisi baik"');

    // Injeksi formula di-escape
    expect(csv).toContain("'=DANGEROUS()");
  });
});
