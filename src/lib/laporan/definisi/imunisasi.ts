import { prisma } from "@/lib/prisma";
import { formatNomorRm } from "@/lib/nomor-rm";
import { hitungUsia, formatUsia } from "@/lib/usia";
import { formatTanggalLengkapWib } from "@/lib/waktu-wib";
import { selesaikanPeriodeLaporan } from "../periode";
import type { LaporanDefinisi, LaporanFilter, LaporanDataResult } from "../types";

export interface ImunisasiRow {
  id: string;
  tanggalStr: string;
  tanggalRaw: Date;
  noRm: string;
  namaBalita: string;
  jenisKelamin: string;
  usiaBalita: string;
  daftarVaksin: string;
  beratBadanKg: string;
  tinggiBadanCm: string;
  lingkarKepalaCm: string;
}

export const laporanImunisasi: LaporanDefinisi<ImunisasiRow> = {
  id: "imunisasi",
  judul: "Pelayanan Imunisasi",
  judulDokumen: "LAPORAN PELAYANAN IMUNISASI BALITA",
  deskripsi:
    "Pemberian vaksin bayi & balita, dosis ke, serta pemantauan tumbuh kembang",
  kategori: "Pelayanan",
  iconName: "Syringe",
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
      id: "namaBalita",
      header: "Nama Balita",
      width: 36,
      excelType: "string",
      getValue: (r) => r.namaBalita,
    },
    {
      id: "jenisKelamin",
      header: "JK",
      align: "center",
      width: 14,
      excelType: "string",
      getValue: (r) => r.jenisKelamin,
    },
    {
      id: "usiaBalita",
      header: "Usia",
      width: 24,
      excelType: "string",
      getValue: (r) => r.usiaBalita,
    },
    {
      id: "daftarVaksin",
      header: "Vaksin & Dosis",
      width: 36,
      excelType: "string",
      getValue: (r) => r.daftarVaksin,
    },
    {
      id: "beratBadanKg",
      header: "BB (kg)",
      align: "center",
      width: 18,
      excelType: "string",
      getValue: (r) => r.beratBadanKg,
    },
    {
      id: "tinggiBadanCm",
      header: "TB (cm)",
      align: "center",
      width: 18,
      excelType: "string",
      getValue: (r) => r.tinggiBadanCm,
    },
    {
      id: "lingkarKepalaCm",
      header: "LK (cm)",
      align: "center",
      width: 18,
      excelType: "string",
      getValue: (r) => r.lingkarKepalaCm,
    },
  ],
  async ambilData(
    filter: LaporanFilter,
    options?: { limit?: number; skip?: number },
  ): Promise<LaporanDataResult<ImunisasiRow>> {
    const periode = selesaikanPeriodeLaporan(filter);

    const where: NonNullable<Parameters<typeof prisma.medicalRecord.findMany>[0]>["where"] = {
      jenis: "IMUNISASI",
      tanggal: {
        gte: periode.awalUtc,
        lt: periode.akhirUtc,
      },
      imunisasi: { isNot: null },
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
          imunisasi: {
            select: {
              jenisVaksin: true,
              beratBadanKg: true,
              tinggiBadanCm: true,
              lingkarKepalaCm: true,
              doses: {
                select: {
                  jenisVaksin: true,
                  dosisKe: true,
                },
              },
            },
          },
          patient: {
            select: {
              rmSeq: true,
              nama: true,
              jenisKelamin: true,
              tanggalLahir: true,
            },
          },
        },
      }),
      prisma.medicalRecord.count({ where }),
    ]);

    let totalDosis = 0;

    const rows: ImunisasiRow[] = records.map((r) => {
      const im = r.imunisasi!;
      const dosisList = im.doses.map((d) =>
        d.dosisKe ? `${d.jenisVaksin} ke-${d.dosisKe}` : d.jenisVaksin,
      );
      if (dosisList.length === 0 && im.jenisVaksin) {
        dosisList.push(im.jenisVaksin);
      }
      totalDosis += dosisList.length;

      const usia = hitungUsia(r.patient.tanggalLahir, r.tanggal);
      const dStr = formatTanggalLengkapWib(r.tanggal);

      return {
        id: r.id,
        tanggalStr: dStr.split(", ")[1] || dStr,
        tanggalRaw: r.tanggal,
        noRm: formatNomorRm(r.patient.rmSeq),
        namaBalita: r.patient.nama,
        jenisKelamin: r.patient.jenisKelamin === "LAKI_LAKI" ? "L" : "P",
        usiaBalita: formatUsia(usia),
        daftarVaksin: dosisList.join(", ") || "-",
        beratBadanKg: im.beratBadanKg ? `${im.beratBadanKg}` : "-",
        tinggiBadanCm: im.tinggiBadanCm ? `${im.tinggiBadanCm}` : "-",
        lingkarKepalaCm: im.lingkarKepalaCm ? `${im.lingkarKepalaCm}` : "-",
      };
    });

    const cards = [
      {
        label: "Total Balita Diimunisasi",
        value: totalRows,
        detail: `Periode ${periode.label}`,
        warna: "teal" as const,
      },
      {
        label: "Total Vaksin Diberikan",
        value: totalDosis,
        detail: "Jumlah dosis tercatat",
        warna: "success" as const,
      },
    ];

    return { rows, totalRows, cards, periode };
  },
};
