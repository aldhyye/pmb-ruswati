import { prisma } from "@/lib/prisma";
import { formatNomorRm } from "@/lib/nomor-rm";
import { hitungUsia, formatUsia } from "@/lib/usia";
import { formatTanggalLengkapWib } from "@/lib/waktu-wib";
import { selesaikanPeriodeLaporan } from "../periode";
import type { LaporanDefinisi, LaporanFilter, LaporanDataResult } from "../types";

export interface UmumRow {
  id: string;
  tanggalStr: string;
  tanggalRaw: Date;
  noRm: string;
  namaPasien: string;
  usia: string;
  keluhan: string;
  vitalSign: string;
  diagnosis: string;
  tindakan: string;
}

export const laporanUmum: LaporanDefinisi<UmumRow> = {
  id: "umum",
  judul: "Pemeriksaan Umum",
  judulDokumen: "LAPORAN PELAYANAN PENGOBATAN / PEMERIKSAAN UMUM",
  deskripsi:
    "Pemeriksaan keluhan kesehatan umum, tanda-tanda vital, diagnosis, dan tindakan",
  kategori: "Pelayanan",
  iconName: "Stethoscope",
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
      header: "Nama Pasien",
      width: 36,
      excelType: "string",
      getValue: (r) => r.namaPasien,
    },
    {
      id: "usia",
      header: "Usia",
      width: 20,
      excelType: "string",
      getValue: (r) => r.usia,
    },
    {
      id: "keluhan",
      header: "Keluhan",
      width: 38,
      excelType: "string",
      getValue: (r) => r.keluhan,
    },
    {
      id: "vitalSign",
      header: "Tanda Vital",
      width: 32,
      excelType: "string",
      getValue: (r) => r.vitalSign,
    },
    {
      id: "diagnosis",
      header: "Diagnosis",
      width: 36,
      excelType: "string",
      getValue: (r) => r.diagnosis,
    },
    {
      id: "tindakan",
      header: "Tindakan",
      width: 36,
      excelType: "string",
      getValue: (r) => r.tindakan,
    },
  ],
  async ambilData(
    filter: LaporanFilter,
    options?: { limit?: number; skip?: number },
  ): Promise<LaporanDataResult<UmumRow>> {
    const periode = selesaikanPeriodeLaporan(filter);

    const where: NonNullable<Parameters<typeof prisma.medicalRecord.findMany>[0]>["where"] = {
      jenis: "UMUM",
      tanggal: {
        gte: periode.awalUtc,
        lt: periode.akhirUtc,
      },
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
          keluhan: true,
          tindakan: true,
          umum: {
            select: {
              sistolik: true,
              diastolik: true,
              suhuC: true,
              nadi: true,
              diagnosis: true,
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

    const rows: UmumRow[] = records.map((r) => {
      const u = r.umum;
      const vitals: string[] = [];
      if (u?.sistolik && u?.diastolik) vitals.push(`TD: ${u.sistolik}/${u.diastolik}`);
      if (u?.suhuC) vitals.push(`S: ${u.suhuC}°C`);
      if (u?.nadi) vitals.push(`N: ${u.nadi}x`);

      const usia = hitungUsia(r.patient.tanggalLahir, r.tanggal);
      const dStr = formatTanggalLengkapWib(r.tanggal);

      return {
        id: r.id,
        tanggalStr: dStr.split(", ")[1] || dStr,
        tanggalRaw: r.tanggal,
        noRm: formatNomorRm(r.patient.rmSeq),
        namaPasien: r.patient.nama,
        usia: formatUsia(usia),
        keluhan: r.keluhan || "-",
        vitalSign: vitals.join(", ") || "-",
        diagnosis: u?.diagnosis || "-",
        tindakan: r.tindakan || "-",
      };
    });

    const cards = [
      {
        label: "Total Pemeriksaan Umum",
        value: totalRows,
        detail: `Periode ${periode.label}`,
        warna: "teal" as const,
      },
    ];

    return { rows, totalRows, cards, periode };
  },
};
