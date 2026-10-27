import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { ClinicSettingData } from "@/lib/queries/pengaturan";
import { formatTanggalLengkapWib } from "@/lib/waktu-wib";
import { IDENTITAS_PRAKTIK } from "@/lib/identitas-praktik";
import type { LaporanDefinisi, LaporanDataResult } from "./types";

export interface GeneratePdfOptions<TRow = unknown> {
  laporan: LaporanDefinisi<TRow>;
  dataResult: LaporanDataResult<TRow>;
  clinicSetting: ClinicSettingData;
}

export function generateLaporanPdf<TRow>({
  laporan,
  dataResult,
  clinicSetting,
}: GeneratePdfOptions<TRow>): Buffer {
  const isLandscape = laporan.columns.length > 7;
  const doc = new jsPDF({
    orientation: isLandscape ? "landscape" : "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;

  // 1. Gambar KOP Surat
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(15, 92, 85); // Teal 700
  doc.text(IDENTITAS_PRAKTIK.namaPraktik.toUpperCase(), pageWidth / 2, 14, {
    align: "center",
  });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(85, 98, 95); // Ink 2

  const alamat = clinicSetting.alamatPraktik || IDENTITAS_PRAKTIK.alamatBawaan;
  const wa = clinicSetting.noWhatsapp ? ` | WhatsApp: ${clinicSetting.noWhatsapp}` : "";
  doc.text(`${alamat}${wa}`, pageWidth / 2, 19, { align: "center" });

  // Garis kop ganda
  doc.setDrawColor(15, 92, 85);
  doc.setLineWidth(0.6);
  doc.line(marginX, 22, pageWidth - marginX, 22);
  doc.setLineWidth(0.2);
  doc.line(marginX, 23, pageWidth - marginX, 23);

  // 2. Judul Laporan & Periode
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(30, 42, 40); // Ink
  doc.text(laporan.judulDokumen, pageWidth / 2, 30, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(85, 98, 95);
  doc.text(`Periode: ${dataResult.periode.label}`, pageWidth / 2, 35, {
    align: "center",
  });

  // 3. Susun data tabel
  const headers = laporan.columns.map((c) => c.header);
  const rows = dataResult.rows.map((row, idx) =>
    laporan.columns.map((col) => {
      if (col.id === "no") {
        return (idx + 1).toString();
      }
      const val =
        typeof col.getValue === "function"
          ? col.getValue(row)
          : typeof row === "object" && row !== null
          ? (row as Record<string, unknown>)[col.id]
          : undefined;
      return col.format ? col.format(val, row) : val === null || val === undefined ? "-" : String(val);
    }),
  );

  autoTable(doc, {
    startY: 40,
    margin: { left: marginX, right: marginX, bottom: 25 },
    head: [headers],
    body: rows,
    showHead: "everyPage",
    theme: "plain",
    styles: {
      fontSize: 8,
      cellPadding: 2,
      textColor: [30, 42, 40],
      lineColor: [228, 221, 208],
      lineWidth: 0.2,
      overflow: "linebreak",
    },
    headStyles: {
      fillColor: [15, 92, 85],
      textColor: [255, 255, 255],
      fontStyle: "bold",
      halign: "center",
    },
    alternateRowStyles: {
      fillColor: [251, 248, 243], // paper
    },
  });

  // 4. Ruang Tanda Tangan Bidan (di halaman terakhir)
  const lastTable = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable;
  let finalY = lastTable ? lastTable.finalY + 10 : 60;

  if (finalY + 35 > pageHeight - 20) {
    doc.addPage();
    finalY = 25;
  }

  const signX = pageWidth - marginX - 55;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(30, 42, 40);

  const tglCetak = formatTanggalLengkapWib(new Date());
  doc.text(`Banyumas, ${tglCetak.split(", ")[1] || tglCetak}`, signX, finalY);
  doc.text("Bidan Praktik Mandiri,", signX, finalY + 5);

  doc.setFont("helvetica", "bold");
  doc.text(`( ${IDENTITAS_PRAKTIK.namaBidanDenganGelar} )`, signX, finalY + 28);

  // 5. Footer nomor halaman & tanggal cetak di seluruh halaman
  const totalPages = (doc.internal as unknown as { getNumberOfPages: () => number }).getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(138, 148, 143);

    // Kiri: Cap waktu cetak
    doc.text(`SIM ${IDENTITAS_PRAKTIK.namaSingkat} | Dicetak: ${tglCetak}`, marginX, pageHeight - 8);

    // Kanan: Nomor halaman
    doc.text(
      `Halaman ${i} dari ${totalPages}`,
      pageWidth - marginX,
      pageHeight - 8,
      { align: "right" },
    );
  }

  return Buffer.from(doc.output("arraybuffer"));
}
