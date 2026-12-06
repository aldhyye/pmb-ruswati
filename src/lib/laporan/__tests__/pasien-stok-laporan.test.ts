import { describe, it, expect, vi, beforeEach } from "vitest";
import ExcelJS from "exceljs";
import type { ClinicSettingData } from "@/lib/queries/pengaturan";
import { generateLaporanPdf } from "../pdf";
import { generateLaporanExcel } from "../excel";
import {
  laporanStokObat,
  olahDataStokObat,
  type MedicineDenganBatchInput,
} from "../definisi/stok-obat";

const mockFindManyPatient = vi.fn();
const mockCountPatient = vi.fn();

vi.mock("@/lib/prisma", () => ({
  prisma: {
    patient: {
      findMany: (...args: unknown[]) => mockFindManyPatient(...args),
      count: (...args: unknown[]) => mockCountPatient(...args),
    },
  },
}));

import { laporanPasien } from "../definisi/pasien";

const mockClinicSetting: ClinicSettingData = {
  id: 1,
  kuotaHarian: 10,
  hariBuka: "1,2,3,4,5,6",
  maksHariBooking: 14,
  noWhatsapp: "08123456789",
  alamatPraktik: null,
};

describe("Laporan Pasien (kolom Tgl Lahir & Nama Orang Tua)", () => {
  beforeEach(() => {
    mockFindManyPatient.mockReset();
    mockCountPatient.mockReset();
  });

  it("menempatkan kolom Tgl Lahir sebelum Usia dan menyertakan Nama Orang Tua", () => {
    const ids = laporanPasien.columns.map((c) => c.id);
    const idxTglLahir = ids.indexOf("tanggalLahirStr");
    const idxUsia = ids.indexOf("usia");
    const idxOrtu = ids.indexOf("namaOrangTua");

    expect(idxTglLahir).toBeGreaterThan(-1);
    expect(idxUsia).toBeGreaterThan(-1);
    expect(idxTglLahir).toBeLessThan(idxUsia);
    expect(idxOrtu).toBeGreaterThan(-1);

    expect(laporanPasien.columns[idxTglLahir].header).toBe("Tgl Lahir");
    expect(laporanPasien.columns[idxOrtu].header).toBe("Nama Orang Tua");
  });

  it("mengisi Tgl Lahir (format panjang Indonesia) dan Nama Orang Tua ('-' bila kosong) serta mengekspor ke PDF & Excel", async () => {
    mockFindManyPatient.mockResolvedValue([
      {
        id: "pat-1",
        rmSeq: 1,
        nama: "Arjuna Pratama",
        jenisKelamin: "LAKI_LAKI",
        tanggalLahir: new Date("2020-03-12T00:00:00.000Z"),
        namaOrangTua: "Rina Lestari",
        alamat: "Dusun Mawar RT 01/RW 02, Desa Contoh",
        telepon: "081200000001",
        aktif: true,
        createdAt: new Date("2026-04-01T02:00:00.000Z"),
      },
      {
        id: "pat-2",
        rmSeq: 2,
        nama: "Sari Wulandari",
        jenisKelamin: "PEREMPUAN",
        tanggalLahir: new Date("1998-08-17T00:00:00.000Z"),
        namaOrangTua: null,
        alamat: "Dusun Melati RT 03/RW 02, Desa Contoh",
        telepon: "081200000002",
        aktif: true,
        createdAt: new Date("2026-04-02T03:00:00.000Z"),
      },
    ]);
    mockCountPatient.mockResolvedValue(2);

    const hasil = await laporanPasien.ambilData({});
    expect(mockFindManyPatient).toHaveBeenCalledWith(
      expect.objectContaining({
        select: expect.objectContaining({ namaOrangTua: true }),
      }),
    );

    expect(hasil.rows).toHaveLength(2);
    expect(hasil.rows[0].tanggalLahirStr).toBe("12 Maret 2020");
    expect(hasil.rows[0].namaOrangTua).toBe("Rina Lestari");
    expect(hasil.rows[1].tanggalLahirStr).toBe("17 Agustus 1998");
    expect(hasil.rows[1].namaOrangTua).toBe("-");

    // Ekspor PDF dan Excel laporan pasien berhasil memuat kolom baru & ringkasan
    const pdfBuf = generateLaporanPdf({
      laporan: laporanPasien,
      dataResult: hasil,
      clinicSetting: mockClinicSetting,
    });
    const pdfText = pdfBuf.toString("binary");
    expect(pdfText).toContain("12 Maret 2020");
    expect(pdfText).toContain("Rina Lestari");
    expect(pdfText).toContain(
      "Total Pasien Terdaftar: 2 | Pasien Aktif: 2 | Pasien Nonaktif: 0",
    );
    expect(pdfText).not.toContain("Banyumas");

    const excelBuf = await generateLaporanExcel({
      laporan: laporanPasien,
      dataResult: hasil,
      clinicSetting: mockClinicSetting,
    });
    const wb = new ExcelJS.Workbook();
    // @ts-expect-error buffer type compatible with ExcelJS load
    await wb.xlsx.load(excelBuf);
    const sheet = wb.worksheets[0];
    expect(sheet.getCell("A4").value).toBe(
      "Total Pasien Terdaftar: 2 | Pasien Aktif: 2 | Pasien Nonaktif: 0",
    );
    const headerRow = sheet.getRow(6).values as unknown[];
    expect(headerRow).toContain("Tgl Lahir");
    expect(headerRow).toContain("Nama Orang Tua");
  });
});

describe("Laporan Stok Obat (status & ringkasan berbasis total per obat)", () => {
  const TODAY = "2026-04-20";

  it("menghitung status dari TOTAL obat: Vitamin C (2 batch) aman, Kalsium Laktat menyembunyikan batch kosong, obat total 0 tampil 1 baris Stok Habis", () => {
    const medicines: MedicineDenganBatchInput[] = [
      // Kasus 1: Vitamin C — batasMin 50, dua batch (30 + 40 = 70 > 50) -> KEDUA batch Aman, bukan Menipis
      {
        id: "med-vitc",
        nama: "Vitamin C 250 mg",
        satuan: "Tablet",
        batasMinimum: 50,
        batches: [
          { id: "b-vitc-1", jumlahSisa: 30, kedaluwarsa: new Date("2027-01-10T00:00:00.000Z") },
          { id: "b-vitc-2", jumlahSisa: 40, kedaluwarsa: new Date("2027-06-15T00:00:00.000Z") },
        ],
      },
      // Kasus 2: Kalsium Laktat — batasMin 80, satu batch kosong (0) + satu batch berstok (120) -> batch 0 tidak tampil
      {
        id: "med-kalk",
        nama: "Kalsium Laktat 500 mg",
        satuan: "Tablet",
        batasMinimum: 80,
        batches: [
          { id: "b-kalk-0", jumlahSisa: 0, kedaluwarsa: new Date("2026-10-01T00:00:00.000Z") },
          { id: "b-kalk-1", jumlahSisa: 120, kedaluwarsa: new Date("2027-03-01T00:00:00.000Z") },
        ],
      },
      // Kasus 3: Obat total 0 (dua batch kosong) -> tampil 1 baris Stok Habis
      {
        id: "med-asmef",
        nama: "Asam Mefenamat 500 mg",
        satuan: "Tablet",
        batasMinimum: 20,
        batches: [
          { id: "b-asmef-1", jumlahSisa: 0, kedaluwarsa: new Date("2026-12-01T00:00:00.000Z") },
          { id: "b-asmef-2", jumlahSisa: 0, kedaluwarsa: new Date("2027-02-01T00:00:00.000Z") },
        ],
      },
      // Kasus 4: Obat menipis (2 batch: 15 + 20 = 35 <= 60) -> kedua baris Stok Menipis, terhitung 1 obat menipis
      {
        id: "med-vitb6",
        nama: "Vitamin B6 10 mg",
        satuan: "Tablet",
        batasMinimum: 60,
        batches: [
          { id: "b-vitb6-1", jumlahSisa: 15, kedaluwarsa: new Date("2027-01-01T00:00:00.000Z") },
          { id: "b-vitb6-2", jumlahSisa: 20, kedaluwarsa: new Date("2027-05-01T00:00:00.000Z") },
        ],
      },
      // Kasus 5: Kondisi ED / Hampir ED tetap per batch
      {
        id: "med-amox",
        nama: "Amoksisilin 500 mg",
        satuan: "Kapsul",
        batasMinimum: 30,
        batches: [
          { id: "b-amox-exp", jumlahSisa: 10, kedaluwarsa: new Date("2026-04-01T00:00:00.000Z") },
          { id: "b-amox-hampir", jumlahSisa: 20, kedaluwarsa: new Date("2026-05-05T00:00:00.000Z") },
          { id: "b-amox-aman", jumlahSisa: 100, kedaluwarsa: new Date("2027-04-01T00:00:00.000Z") },
        ],
      },
    ];

    const { rows, cards } = olahDataStokObat(medicines, {}, TODAY);

    // Vitamin C: 2 baris, totalObat 70, keduanya Aman
    const vitcRows = rows.filter((r) => r.namaObat === "Vitamin C 250 mg");
    expect(vitcRows).toHaveLength(2);
    expect(vitcRows.every((r) => r.totalObat === 70)).toBe(true);
    expect(vitcRows.every((r) => r.statusGabungan === "Aman")).toBe(true);

    // Kalsium Laktat: batch sisa 0 disembunyikan -> hanya 1 baris (sisa 120, totalObat 120, Aman)
    const kalkRows = rows.filter((r) => r.namaObat === "Kalsium Laktat 500 mg");
    expect(kalkRows).toHaveLength(1);
    expect(kalkRows[0].sisaStok).toBe(120);
    expect(kalkRows[0].totalObat).toBe(120);
    expect(kalkRows[0].statusGabungan).toBe("Aman");

    // Asam Mefenamat: total 0 -> tepat 1 baris Stok Habis
    const asmefRows = rows.filter((r) => r.namaObat === "Asam Mefenamat 500 mg");
    expect(asmefRows).toHaveLength(1);
    expect(asmefRows[0].sisaStok).toBe(0);
    expect(asmefRows[0].totalObat).toBe(0);
    expect(asmefRows[0].kedaluwarsaStr).toBe("-");
    expect(asmefRows[0].statusGabungan).toBe("Stok Habis");

    // Vitamin B6: 2 baris, totalObat 35, keduanya Stok Menipis
    const vitb6Rows = rows.filter((r) => r.namaObat === "Vitamin B6 10 mg");
    expect(vitb6Rows).toHaveLength(2);
    expect(vitb6Rows.every((r) => r.totalObat === 35)).toBe(true);
    expect(vitb6Rows.every((r) => r.statusGabungan === "Stok Menipis")).toBe(true);

    // Amoksisilin: kondisi ED & Hampir ED tetap per batch, batch aman tetap Aman
    const amoxRows = rows.filter((r) => r.namaObat === "Amoksisilin 500 mg");
    expect(amoxRows.map((r) => r.statusGabungan)).toEqual([
      "Kedaluwarsa",
      "Hampir ED (<= 30 hari)",
      "Aman",
    ]);
    expect(amoxRows.every((r) => r.totalObat === 130)).toBe(true);

    // Kartu ringkasan dihitung PER OBAT (5 obat aktif, 2 menipis/habis: asmef & vitb6, 1 hampir & 1 ED)
    expect(cards[0].label).toBe("Total Obat Aktif");
    expect(cards[0].value).toBe(5);
    expect(cards[1].value).toBe(2);
    expect(cards[2].value).toBe("1 hampir | 1 ED");

    // Pastikan kolom Total Obat ada pada definisi laporanStokObat
    expect(laporanStokObat.columns.some((c) => c.id === "totalObat" && c.header === "Total Obat")).toBe(true);
  });
});
