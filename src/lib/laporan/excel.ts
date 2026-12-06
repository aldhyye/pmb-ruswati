import ExcelJS from "exceljs";
import type { ClinicSettingData } from "@/lib/queries/pengaturan";
import { formatTanggalLengkapWib } from "@/lib/waktu-wib";
import { IDENTITAS_PRAKTIK } from "@/lib/identitas-praktik";
import { formatRingkasanCards } from "./pdf";
import type { LaporanDefinisi, LaporanDataResult } from "./types";

export interface GenerateExcelOptions<TRow = unknown> {
  laporan: LaporanDefinisi<TRow>;
  dataResult: LaporanDataResult<TRow>;
  clinicSetting: ClinicSettingData;
}

function indexKeKolomExcel(kolomKe: number): string {
  let n = kolomKe;
  let hasil = "";
  while (n > 0) {
    const sisa = (n - 1) % 26;
    hasil = String.fromCharCode(65 + sisa) + hasil;
    n = Math.floor((n - 1) / 26);
  }
  return hasil || "A";
}

export async function generateLaporanExcel<TRow>({
  laporan,
  dataResult,
}: GenerateExcelOptions<TRow>): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = `SIM ${IDENTITAS_PRAKTIK.namaSingkat}`;
  workbook.lastModifiedBy = IDENTITAS_PRAKTIK.namaBidan;
  workbook.created = new Date();

  const sheetName = laporan.judul.slice(0, 31);
  const sheet = workbook.addWorksheet(sheetName, {
    views: [{ showGridLines: true }],
  });

  const activeColumns = laporan.columns.filter((c) => c.id !== "no");
  const headerValues = ["No", ...activeColumns.map((c) => c.header)];
  const lastMergeCol = indexKeKolomExcel(Math.max(8, headerValues.length));

  // 1. Kop Dokumen
  sheet.mergeCells(`A1:${lastMergeCol}1`);
  const r1 = sheet.getCell("A1");
  r1.value = IDENTITAS_PRAKTIK.namaPraktik.toUpperCase();
  r1.font = { name: "Arial", size: 13, bold: true, color: { argb: "FF0F5C55" } };
  r1.alignment = { horizontal: "left", vertical: "middle" };

  sheet.mergeCells(`A2:${lastMergeCol}2`);
  const r2 = sheet.getCell("A2");
  r2.value = laporan.judulDokumen;
  r2.font = { name: "Arial", size: 11, bold: true, color: { argb: "FF1E2A28" } };
  r2.alignment = { horizontal: "left", vertical: "middle" };

  sheet.mergeCells(`A3:${lastMergeCol}3`);
  const r3 = sheet.getCell("A3");
  const tglCetak = formatTanggalLengkapWib(new Date());
  r3.value = `Periode: ${dataResult.periode.label} | Dicetak: ${tglCetak}`;
  r3.font = { name: "Arial", size: 9, italic: true, color: { argb: "FF55625F" } };
  r3.alignment = { horizontal: "left", vertical: "middle" };

  // Baris Ringkasan (dari dataResult.cards) di bagian atas lembar
  const ringkasanTeks = formatRingkasanCards(dataResult.cards);
  if (ringkasanTeks) {
    sheet.mergeCells(`A4:${lastMergeCol}4`);
    const r4 = sheet.getCell("A4");
    r4.value = ringkasanTeks;
    r4.font = { name: "Arial", size: 9.5, bold: true, color: { argb: "FF0F5C55" } };
    r4.alignment = { horizontal: "left", vertical: "middle" };
  }

  // Baris kosong pemisah
  sheet.addRow([]);

  // 2. Baris Header Tabel
  const headerRow = sheet.addRow(headerValues);
  const headerRowNumber = headerRow.number;
  headerRow.height = 24;

  headerRow.eachCell((cell) => {
    cell.font = { name: "Arial", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF0F5C55" },
    };
    cell.alignment = { horizontal: "center", vertical: "middle" };
    cell.border = {
      top: { style: "thin", color: { argb: "FF0B4540" } },
      left: { style: "thin", color: { argb: "FF0B4540" } },
      bottom: { style: "thin", color: { argb: "FF0B4540" } },
      right: { style: "thin", color: { argb: "FF0B4540" } },
    };
  });

  // 3. Masukkan Data Baris
  dataResult.rows.forEach((row, idx) => {
    const rowValues: (string | number)[] = [idx + 1];

    activeColumns.forEach((col) => {
      const val =
        typeof col.getValue === "function"
          ? col.getValue(row)
          : typeof row === "object" && row !== null
          ? (row as Record<string, unknown>)[col.id]
          : undefined;
      if (val === null || val === undefined) {
        rowValues.push("-");
      } else if (col.excelType === "number" && typeof val === "number") {
        rowValues.push(val);
      } else {
        rowValues.push(col.format ? col.format(val, row) : String(val));
      }
    });

    const dataRow = sheet.addRow(rowValues);
    dataRow.height = 20;

    dataRow.eachCell((cell, colNumber) => {
      cell.font = { name: "Arial", size: 9.5, color: { argb: "FF1E2A28" } };
      cell.border = {
        top: { style: "thin", color: { argb: "FFE4DDD0" } },
        left: { style: "thin", color: { argb: "FFE4DDD0" } },
        bottom: { style: "thin", color: { argb: "FFE4DDD0" } },
        right: { style: "thin", color: { argb: "FFE4DDD0" } },
      };

      if (colNumber === 1) {
        cell.alignment = { horizontal: "center", vertical: "middle" };
      } else {
        const colDef = activeColumns[colNumber - 2];
        if (colDef?.align === "center") {
          cell.alignment = { horizontal: "center", vertical: "middle" };
        } else if (colDef?.align === "right" || colDef?.excelType === "number") {
          cell.alignment = { horizontal: "right", vertical: "middle" };
          if (typeof cell.value === "number") {
            cell.numFmt = "#,##0";
          }
        } else {
          cell.alignment = { horizontal: "left", vertical: "middle" };
        }
      }
    });
  });

  // 4. Baris Ringkasan Total di Bawah
  const summaryRow = sheet.addRow([`Total Data: ${dataResult.totalRows} baris`]);
  summaryRow.height = 22;
  const sumCell = summaryRow.getCell(1);
  sumCell.font = { name: "Arial", size: 9.5, bold: true, color: { argb: "FF0F5C55" } };
  sumCell.alignment = { horizontal: "left", vertical: "middle" };
  sumCell.border = {
    top: { style: "thin", color: { argb: "FF0F5C55" } },
    bottom: { style: "double", color: { argb: "FF0F5C55" } },
  };

  // 5. Sesuaikan Lebar Kolom (hanya menghitung mulai baris header tabel)
  sheet.columns.forEach((col, idx) => {
    let maxLen = headerValues[idx]?.length || 10;
    col.eachCell?.({ includeEmpty: false }, (c) => {
      if (Number(c.row) < headerRowNumber) return;
      const s = c.value ? String(c.value) : "";
      if (s.length > maxLen && s.length < 50) {
        maxLen = s.length;
      }
    });
    col.width = Math.max(10, Math.min(45, maxLen + 3));
  });

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}
