import { jsPDF } from "jspdf";
import autoTable, { type Styles } from "jspdf-autotable";
import type { ClinicSettingData } from "@/lib/queries/pengaturan";
import { formatTanggalLengkapWib } from "@/lib/waktu-wib";
import { IDENTITAS_PRAKTIK } from "@/lib/identitas-praktik";
import type {
  LaporanColumn,
  LaporanDefinisi,
  LaporanDataResult,
  RingkasanCard,
} from "./types";

export interface GeneratePdfOptions<TRow = unknown> {
  laporan: LaporanDefinisi<TRow>;
  dataResult: LaporanDataResult<TRow>;
  clinicSetting: ClinicSettingData;
}

export function formatRingkasanCards(cards: RingkasanCard[]): string {
  if (!cards || cards.length === 0) return "";
  return cards.map((c) => `${c.label}: ${c.value}`).join(" | ");
}

function bangunColumnStyles<TRow>(
  columns: LaporanColumn<TRow>[],
  usableWidth: number,
): Record<number, Partial<Styles>> {
  const styles: Record<number, Partial<Styles>> = {};
  const semuaPunyaLebar = columns.every(
    (c) => typeof c.width === "number" && c.width > 0,
  );
  const totalLebar = semuaPunyaLebar
    ? columns.reduce((sum, c) => sum + (c.width ?? 0), 0)
    : 0;

  columns.forEach((col, idx) => {
    const colStyle: Partial<Styles> = {};
    if (col.align) {
      colStyle.halign = col.align;
    }
    if (semuaPunyaLebar && totalLebar > 0 && col.width) {
      colStyle.cellWidth = Number(((col.width / totalLebar) * usableWidth).toFixed(2));
    }
    if (Object.keys(colStyle).length > 0) {
      styles[idx] = colStyle;
    }
  });

  return styles;
}

export function generateLaporanPdf<TRow>({
  laporan,
  dataResult,
  clinicSetting,
}: GeneratePdfOptions<TRow>): Buffer {
  const isLandscape = laporan.columns.length > 7;
  const isDense = laporan.columns.length >= 11;
  const marginX = 14;
  const alamat = clinicSetting.alamatPraktik || IDENTITAS_PRAKTIK.alamatBawaan;
  const wa = clinicSetting.noWhatsapp ? ` | WhatsApp: ${clinicSetting.noWhatsapp}` : "";
  const ringkasanTeks = formatRingkasanCards(dataResult.cards);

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
      return col.format
        ? col.format(val, row)
        : val === null || val === undefined
        ? "-"
        : String(val);
    }),
  );

  const buatDokumen = (pisahkanBarisAkhir: number) => {
    const doc = new jsPDF({
      orientation: isLandscape ? "landscape" : "portrait",
      unit: "mm",
      format: "a4",
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const usableWidth = pageWidth - marginX * 2;

    // 1. Kop Surat
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(15, 92, 85);
    doc.text(IDENTITAS_PRAKTIK.namaPraktik.toUpperCase(), pageWidth / 2, 14, {
      align: "center",
    });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(85, 98, 95);
    doc.text(`${alamat}${wa}`, pageWidth / 2, 19, { align: "center" });

    doc.setDrawColor(15, 92, 85);
    doc.setLineWidth(0.6);
    doc.line(marginX, 22, pageWidth - marginX, 22);
    doc.setLineWidth(0.2);
    doc.line(marginX, 23, pageWidth - marginX, 23);

    // 2. Judul Laporan, Periode, dan Ringkasan
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(30, 42, 40);
    doc.text(laporan.judulDokumen, pageWidth / 2, 30, { align: "center" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(85, 98, 95);
    doc.text(`Periode: ${dataResult.periode.label}`, pageWidth / 2, 35, {
      align: "center",
    });

    let tableStartY = 40;
    if (ringkasanTeks) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(30, 42, 40);
      const ringkasanLines = doc.splitTextToSize(ringkasanTeks, usableWidth) as string[];
      doc.text(ringkasanLines, pageWidth / 2, 40, { align: "center" });
      tableStartY = 40 + ringkasanLines.length * 4 + 2;
    }

    // 3. Tabel Data
    const columnStyles = bangunColumnStyles(laporan.columns, usableWidth);
    const sharedTableOptions = {
      margin: { left: marginX, right: marginX, bottom: 25 },
      head: [headers],
      showHead: "everyPage" as const,
      theme: "plain" as const,
      styles: {
        fontSize: isDense ? 7 : 8,
        cellPadding: isDense ? 1.4 : 2,
        textColor: [30, 42, 40] as [number, number, number],
        lineColor: [228, 221, 208] as [number, number, number],
        lineWidth: 0.2,
        overflow: "linebreak" as const,
      },
      headStyles: {
        fillColor: [15, 92, 85] as [number, number, number],
        textColor: [255, 255, 255] as [number, number, number],
        fontStyle: "bold" as const,
        halign: "center" as const,
      },
      alternateRowStyles: {
        fillColor: [251, 248, 243] as [number, number, number],
      },
      columnStyles,
    };

    if (pisahkanBarisAkhir > 0 && rows.length > pisahkanBarisAkhir) {
      autoTable(doc, {
        ...sharedTableOptions,
        startY: tableStartY,
        body: rows.slice(0, rows.length - pisahkanBarisAkhir),
      });
      doc.addPage();
      autoTable(doc, {
        ...sharedTableOptions,
        startY: 16,
        body: rows.slice(rows.length - pisahkanBarisAkhir),
      });
    } else {
      autoTable(doc, {
        ...sharedTableOptions,
        startY: tableStartY,
        body: rows,
      });
    }

    const lastTable = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable;
    const finalY = lastTable ? lastTable.finalY + 10 : tableStartY + 20;

    return { doc, finalY, pageWidth, pageHeight };
  };

  // Cegah blok tanda tangan berdiri sendirian di halaman baru bila baris > 3
  let hasil = buatDokumen(0);
  if (rows.length > 3 && hasil.finalY + 35 > hasil.pageHeight - 20) {
    hasil = buatDokumen(2);
  }

  const { doc, pageWidth, pageHeight } = hasil;
  let finalY = hasil.finalY;

  if (finalY + 35 > pageHeight - 20) {
    doc.addPage();
    finalY = 25;
  }

  // 4. Ruang Tanda Tangan Bidan
  const signX = pageWidth - marginX - 55;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(30, 42, 40);

  const tglCetak = formatTanggalLengkapWib(new Date());
  doc.text(
    `${IDENTITAS_PRAKTIK.kotaTandaTangan}, ${tglCetak.split(", ")[1] || tglCetak}`,
    signX,
    finalY,
  );
  doc.text("Bidan Praktik Mandiri,", signX, finalY + 5);

  doc.setFont("helvetica", "bold");
  doc.text(`( ${IDENTITAS_PRAKTIK.namaBidanDenganGelar} )`, signX, finalY + 28);

  // 5. Footer nomor halaman & tanggal cetak di seluruh halaman
  const totalPages = (
    doc.internal as unknown as { getNumberOfPages: () => number }
  ).getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(138, 148, 143);

    doc.text(
      `SIM ${IDENTITAS_PRAKTIK.namaSingkat} | Dicetak: ${tglCetak}`,
      marginX,
      pageHeight - 8,
    );
    doc.text(`Halaman ${i} dari ${totalPages}`, pageWidth - marginX, pageHeight - 8, {
      align: "right",
    });
  }

  return Buffer.from(doc.output("arraybuffer"));
}
