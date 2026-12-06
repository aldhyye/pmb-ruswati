import { describe, it, expect } from "vitest";
import ExcelJS from "exceljs";
import { IDENTITAS_PRAKTIK } from "@/lib/identitas-praktik";
import { generateLaporanPdf } from "../pdf";
import { generateLaporanExcel } from "../excel";
import { laporanKunjunganBulanan, type KunjunganRow } from "../definisi/kunjungan-bulanan";
import { daftarSemuaLaporan } from "../registry";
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
      usiaLabel: "28 thn",
      kategoriLabel: "DEWASA",
      jenisLayanan: "ANC",
      statusPasien: "Baru",
      keluhanTindakan: "Pemeriksaan kehamilan",
    },
  ],
  totalRows: 1,
  cards: [{ label: "Total Kunjungan", value: 1 }],
  periode: {
    label: "Oktober 2026",
    slug: "2026-10",
    dari: "2026-10-01",
    sampai: "2026-10-31",
    awalUtc: new Date("2026-09-30T17:00:00.000Z"),
    akhirUtc: new Date("2026-10-31T17:00:00.000Z"),
  },
};

describe("Standar Identitas Praktik dan Bidan pada Laporan (13d)", () => {
  it("konstanta IDENTITAS_PRAKTIK sesuai aturan resmi", () => {
    // 1. Nama faskes kop surat: "Praktik Mandiri Bidan Ruswati" (tanpa gelar)
    expect(IDENTITAS_PRAKTIK.namaPraktik).toBe("Praktik Mandiri Bidan Ruswati");
    expect(IDENTITAS_PRAKTIK.namaPraktik).not.toMatch(/STR|S\.Tr|S\.ST/i);

    // 2. Ruang tanda tangan resmi: "Bdn. Ruswati, S.ST." (bukan STR, bukan format lain)
    expect(IDENTITAS_PRAKTIK.namaBidanDenganGelar).toBe("Bdn. Ruswati, S.ST.");
    expect(IDENTITAS_PRAKTIK.namaBidanDenganGelar).not.toMatch(/STR|S\.Tr/i);

    // 3. Kota tanda tangan & alamat bawaan resmi Purbalingga
    expect(IDENTITAS_PRAKTIK.kotaTandaTangan).toBe("Purbalingga");
    expect(IDENTITAS_PRAKTIK.alamatBawaan).toBe(
      "Desa Sumilir RT 05 RW 02, Kec. Kemangkon, Kab. Purbalingga, Jawa Tengah",
    );
  });

  it("kop dan tanda tangan di PDF mematuhi standar nama resmi dan kota Purbalingga", () => {
    const pdfBuffer = generateLaporanPdf({
      laporan: laporanKunjunganBulanan,
      dataResult: mockDataResult,
      clinicSetting: { ...mockClinicSetting, alamatPraktik: null },
    });

    const pdfText = pdfBuffer.toString("binary");

    // Kop wajib PRAKTIK MANDIRI BIDAN RUSWATI & alamat bawaan baru
    expect(pdfText).toContain("PRAKTIK MANDIRI BIDAN RUSWATI");
    expect(pdfText).toContain(
      "Desa Sumilir RT 05 RW 02, Kec. Kemangkon, Kab. Purbalingga, Jawa Tengah",
    );

    // DILARANG memuat gelar di kop seperti S.Tr, STR, dsb.
    expect(pdfText).not.toContain("PRAKTIK MANDIRI BIDAN RUSWATI, S.Tr");
    expect(pdfText).not.toContain("S.Tr.Keb");
    expect(pdfText).not.toContain("S.Tr");

    // Tanda tangan wajib Bdn. Ruswati, S.ST. di Purbalingga (tidak lagi Banyumas)
    expect(pdfText).toContain("Bdn. Ruswati, S.ST.");
    expect(pdfText).toContain("Purbalingga,");
    expect(pdfText).not.toContain("Banyumas");
  });

  it("kop dan metadata di Excel mematuhi standar nama resmi", async () => {
    const excelBuffer = await generateLaporanExcel({
      laporan: laporanKunjunganBulanan,
      dataResult: mockDataResult,
      clinicSetting: mockClinicSetting,
    });

    const workbook = new ExcelJS.Workbook();
    // @ts-expect-error buffer type compatible with ExcelJS load
    await workbook.xlsx.load(excelBuffer);

    const sheet = workbook.worksheets[0];
    const kopCell = sheet.getCell("A1").value;

    expect(kopCell).toBe("PRAKTIK MANDIRI BIDAN RUSWATI");
    expect(String(kopCell)).not.toContain("S.Tr");
    expect(String(kopCell)).not.toContain("STR");
    expect(String(kopCell)).not.toContain("S.ST");

    expect(workbook.creator).toBe("SIM PMB Ruswati");
    expect(workbook.lastModifiedBy).toBe("Bidan Ruswati");
  });

  it("semua jenis laporan (9 jenis) terdaftar dan menggunakan kontrak kolom standar", () => {
    const list = daftarSemuaLaporan();
    expect(list.length).toBe(9);
    for (const def of list) {
      expect(def.judulDokumen).toBeTruthy();
      expect(def.columns.length).toBeGreaterThan(0);
    }
  });
});
