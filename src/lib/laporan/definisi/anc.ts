import { prisma } from "@/lib/prisma";
import { formatNomorRm } from "@/lib/nomor-rm";
import { hitungUsia, formatUsia } from "@/lib/usia";
import { formatTanggalLengkapWib } from "@/lib/waktu-wib";
import { selesaikanPeriodeLaporan } from "../periode";
import type { LaporanDefinisi, LaporanFilter, LaporanDataResult } from "../types";

export interface AncRow {
  id: string;
  tanggalStr: string;
  tanggalRaw: Date;
  noRm: string;
  namaPasien: string;
  usiaIbu: string;
  usiaKehamilanMinggu: number;
  tekananDarah: string;
  beratBadanKg: number;
  tinggiFundusCm: string;
  djj: string;
  lilaCm: string;
  statusTd: string;
}

export const laporanAnc: LaporanDefinisi<AncRow> = {
  id: "anc",
  judul: "Pemeriksaan Kehamilan (ANC)",
  judulDokumen: "LAPORAN PELAYANAN ANTENATAL CARE (ANC)",
  deskripsi:
    "Catatan pemeriksaan kehamilan, usia gestasi, tensi, TFU, DJJ, dan ukuran LiLA",
  kategori: "Pelayanan",
  iconName: "HeartPulse",
  columns: [
    {
      id: "no",
      header: "No",
      align: "center",
      width: 10,
      excelType: "number",
      getValue: () => 0,
    },
    {
      id: "tanggalStr",
      header: "Tanggal",
      width: 25,
      excelType: "string",
      getValue: (r) => r.tanggalStr,
    },
    {
      id: "noRm",
      header: "No. RM",
      width: 22,
      excelType: "string",
      getValue: (r) => r.noRm,
    },
    {
      id: "namaPasien",
      header: "Nama Ibu",
      width: 36,
      excelType: "string",
      getValue: (r) => r.namaPasien,
    },
    {
      id: "usiaIbu",
      header: "Usia",
      width: 18,
      excelType: "string",
      getValue: (r) => r.usiaIbu,
    },
    {
      id: "usiaKehamilanMinggu",
      header: "Gestasi (Mgg)",
      align: "center",
      width: 20,
      excelType: "number",
      getValue: (r) => r.usiaKehamilanMinggu,
    },
    {
      id: "tekananDarah",
      header: "TD (mmHg)",
      align: "center",
      width: 22,
      excelType: "string",
      getValue: (r) => r.tekananDarah,
    },
    {
      id: "beratBadanKg",
      header: "BB (kg)",
      align: "center",
      width: 18,
      excelType: "number",
      getValue: (r) => r.beratBadanKg,
    },
    {
      id: "tinggiFundusCm",
      header: "TFU (cm)",
      align: "center",
      width: 18,
      excelType: "string",
      getValue: (r) => r.tinggiFundusCm,
    },
    {
      id: "djj",
      header: "DJJ (x/m)",
      align: "center",
      width: 18,
      excelType: "string",
      getValue: (r) => r.djj,
    },
    {
      id: "lilaCm",
      header: "LiLA (cm)",
      align: "center",
      width: 18,
      excelType: "string",
      getValue: (r) => r.lilaCm,
    },
  ],
  async ambilData(
    filter: LaporanFilter,
    options?: { limit?: number; skip?: number },
  ): Promise<LaporanDataResult<AncRow>> {
    const periode = selesaikanPeriodeLaporan(filter);

    const where: NonNullable<Parameters<typeof prisma.medicalRecord.findMany>[0]>["where"] = {
      jenis: "ANC",
      tanggal: {
        gte: periode.awalUtc,
        lt: periode.akhirUtc,
      },
      anc: { isNot: null },
    };

    const [records, totalRows] = await Promise.all([
      prisma.medicalRecord.findMany({
        where,
        orderBy: { tanggal: "asc" },
        skip: options?.skip,
        take: options?.limit,
        select: {
          id: true,
          tanggal: true,
          anc: {
            select: {
              usiaKehamilanMinggu: true,
              sistolik: true,
              diastolik: true,
              beratBadanKg: true,
              tinggiFundusCm: true,
              djj: true,
              lilaCm: true,
              statusTd: true,
            },
          },
          patient: {
            select: {
              rmSeq: true,
              nama: true,
              tanggalLahir: true,
            },
          },
        },
      }),
      prisma.medicalRecord.count({ where }),
    ]);

    let hipertensiCount = 0;
    let kekCount = 0;

    const rows: AncRow[] = records.map((r) => {
      const anc = r.anc!;
      const sistolik = anc.sistolik;
      const diastolik = anc.diastolik;
      if (sistolik >= 140 || diastolik >= 90) {
        hipertensiCount++;
      }
      const lila = anc.lilaCm ? Number(anc.lilaCm) : null;
      if (lila && lila < 23.5) {
        kekCount++;
      }

      const usia = hitungUsia(r.patient.tanggalLahir, r.tanggal);
      const dStr = formatTanggalLengkapWib(r.tanggal);

      return {
        id: r.id,
        tanggalStr: dStr.split(", ")[1] || dStr,
        tanggalRaw: r.tanggal,
        noRm: formatNomorRm(r.patient.rmSeq),
        namaPasien: r.patient.nama,
        usiaIbu: formatUsia(usia),
        usiaKehamilanMinggu: anc.usiaKehamilanMinggu,
        tekananDarah: `${sistolik}/${diastolik}`,
        beratBadanKg: Number(anc.beratBadanKg),
        tinggiFundusCm: anc.tinggiFundusCm ? `${anc.tinggiFundusCm}` : "-",
        djj: anc.djj ? `${anc.djj}` : "-",
        lilaCm: anc.lilaCm ? `${anc.lilaCm}` : "-",
        statusTd: anc.statusTd || "-",
      };
    });

    const cards = [
      {
        label: "Total Pemeriksaan ANC",
        value: totalRows,
        detail: `Periode ${periode.label}`,
        warna: "teal" as const,
      },
      {
        label: "Deteksi Hipertensi",
        value: hipertensiCount,
        detail: "TD >= 140/90 mmHg",
        warna: hipertensiCount > 0 ? ("warning" as const) : ("neutral" as const),
      },
      {
        label: "Risiko KEK (LiLA < 23.5)",
        value: kekCount,
        detail: "Kekurangan Energi Kronis",
        warna: kekCount > 0 ? ("danger" as const) : ("neutral" as const),
      },
    ];

    return { rows, totalRows, cards, periode };
  },
};
