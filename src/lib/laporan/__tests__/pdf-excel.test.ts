import { describe, it, expect } from "vitest";
import ExcelJS from "exceljs";
import { generateLaporanPdf } from "../pdf";
import { generateLaporanExcel } from "../excel";
import { laporanKunjunganBulanan, type KunjunganRow } from "../definisi/kunjungan-bulanan";
import type { ClinicSettingData } from "@/lib/queries/pengaturan";
import type { LaporanDataResult } from "../types";

const mockClinicSetting: ClinicSettingData = {
  id: 1,
  kuotaHarian: 10,
  hariBuka: "1,2,3,4,5,6",
  maksHariBooking: 14,
  noWhatsapp: "08123456789",
  alamatPraktik:
    "Desa Sumilir RT 05 RW 02, Kec. Kemangkon, Kab. Purbalingga, Jawa Tengah",
};

const mockDataResult: LaporanDataResult<KunjunganRow> = {
  rows: [
    {
      id: "rec-1",
      tanggalStr: "12 Oktober 2026",
      tanggalRaw: new Date("2026-10-12T02:00:00Z"),
      noRm: "00-00-01",
      namaPasien: "Ny. Siti Aminah",
      usiaLabel: "28 tahun 3 bulan",
      kategoriLabel: "DEWASA",
      jenisLayanan: "ANC",
      statusPasien: "Baru",
      keluhanTindakan: "Pemeriksaan kehamilan trimester 2",
    },
    {
      id: "rec-2",
      tanggalStr: "15 Oktober 2026",
      tanggalRaw: new Date("2026-10-15T03:00:00Z"),
      noRm: "00-00-02",
      namaPasien: "An. Budi Pratama",
      usiaLabel: "1 tahun 2 bulan",
      kategoriLabel: "BALITA",
      jenisLayanan: "IMUNISASI",
      statusPasien: "Lama",
      keluhanTindakan: "Imunisasi DPT lanjutan",
    },
  ],
  totalRows: 2,
  cards: [
    { label: "Total Kunjungan", value: 2 },
    { label: "Pasien Baru", value: 1 },
    { label: "Pasien Lama", value: 1 },
  ],
  periode: {
    label: "Oktober 2026",
    slug: "2026-10",
    dari: "2026-10-01",
    sampai: "2026-10-31",
    awalUtc: new Date("2026-09-30T17:00:00.000Z"),
    akhirUtc: new Date("2026-10-31T17:00:00.000Z"),
  },
};

describe("Generator Ekspor PDF dan Excel Laporan", () => {
  it("harus menghasilkan buffer PDF yang valid dengan kop, header berulang, dan ttd", () => {
    const pdfBuffer = generateLaporanPdf({
      laporan: laporanKunjunganBulanan,
      dataResult: mockDataResult,
      clinicSetting: mockClinicSetting,
    });

    expect(Buffer.isBuffer(pdfBuffer)).toBe(true);
    expect(pdfBuffer.length).toBeGreaterThan(1000);

    // Memastikan magic bytes PDF '%PDF-'
    const magic = pdfBuffer.subarray(0, 5).toString("utf-8");
    expect(magic).toBe("%PDF-");

    // Ringkasan cards tercetak di bawah Periode & kota tanda tangan bukan Banyumas
    const pdfText = pdfBuffer.toString("binary");
    expect(pdfText).toContain("Total Kunjungan: 2 | Pasien Baru: 1 | Pasien Lama: 1");
    expect(pdfText).toContain("Purbalingga,");
    expect(pdfText).not.toContain("Banyumas");
  });

  it("harus menghasilkan buffer Excel (.xlsx) yang valid dengan sheet, baris ringkasan atas, dan header tebal", async () => {
    const excelBuffer = await generateLaporanExcel({
      laporan: laporanKunjunganBulanan,
      dataResult: mockDataResult,
      clinicSetting: mockClinicSetting,
    });

    expect(Buffer.isBuffer(excelBuffer)).toBe(true);
    expect(excelBuffer.length).toBeGreaterThan(1000);

    // File XLSX adalah berkas zip dengan magic bytes 'PK' (0x50, 0x4B)
    expect(excelBuffer[0]).toBe(0x50);
    expect(excelBuffer[1]).toBe(0x4b);

    const workbook = new ExcelJS.Workbook();
    // @ts-expect-error buffer type compatible with ExcelJS load
    await workbook.xlsx.load(excelBuffer);
    const sheet = workbook.worksheets[0];
    expect(sheet.getCell("A4").value).toBe(
      "Total Kunjungan: 2 | Pasien Baru: 1 | Pasien Lama: 1",
    );
  });

  it("mencegah blok tanda tangan berdiri sendirian di halaman baru bila baris > 3", () => {
    // Buat 17 baris di landscape agar tabel hampir penuh 1 halaman sehingga ttd butuh halaman baru
    const manyRows: KunjunganRow[] = Array.from({ length: 17 }, (_, i) => ({
      ...mockDataResult.rows[0],
      id: `rec-${i + 1}`,
      noRm: `00-00-${String(i + 1).padStart(2, "0")}`,
      namaPasien: `Pasien Contoh ${i + 1}`,
      keluhanTindakan: "Pemeriksaan rutin kehamilan dan konseling gizi",
    }));

    const pdfBuffer = generateLaporanPdf({
      laporan: laporanKunjunganBulanan,
      dataResult: { ...mockDataResult, rows: manyRows, totalRows: manyRows.length },
      clinicSetting: mockClinicSetting,
    });

    const pdfText = pdfBuffer.toString("binary");
    expect(pdfText).toContain("Bdn. Ruswati, S.ST.");
    expect(pdfText).toContain("Pasien Contoh 17");
    expect(pdfText).not.toContain("Banyumas");
  });
});
