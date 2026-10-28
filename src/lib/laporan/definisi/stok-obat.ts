import { prisma } from "@/lib/prisma";
import { statusStok, statusKedaluwarsa } from "@/lib/stok";
import { getTodayJakartaYmd } from "@/lib/periode";
import { selesaikanPeriodeLaporan } from "../periode";
import type { LaporanDefinisi, LaporanFilter, LaporanDataResult } from "../types";

export interface StokObatRow {
  id: string;
  namaObat: string;
  satuan: string;
  sisaStok: number;
  batasMinimum: number;
  kedaluwarsaStr: string;
  statusStokLabel: string;
  statusKedaluwarsaLabel: string;
  statusGabungan: string;
}

export const laporanStokObat: LaporanDefinisi<StokObatRow> = {
  id: "stok-obat",
  judul: "Stok Obat Saat Ini",
  judulDokumen: "LAPORAN INVENTARIS PERSEDIAAN OBAT DAN BATCH",
  deskripsi:
    "Persediaan stok obat per batch, sisa stok, batas minimum, serta status kedaluwarsa",
  kategori: "Logistik",
  iconName: "Pill",
  filterFields: [
    {
      name: "status",
      label: "Status Stok",
      options: [
        { value: "", label: "Semua Status" },
        { value: "perhatian", label: "Perlu Perhatian (Menipis / Hampir ED)" },
        { value: "menipis", label: "Menipis / Habis" },
        { value: "kedaluwarsa", label: "Kedaluwarsa" },
      ],
    },
  ],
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
      id: "namaObat",
      header: "Nama Obat",
      width: 44,
      excelType: "string",
      getValue: (r) => r.namaObat,
    },
    {
      id: "satuan",
      header: "Satuan",
      align: "center",
      width: 18,
      excelType: "string",
      getValue: (r) => r.satuan,
    },
    {
      id: "sisaStok",
      header: "Sisa Stok",
      align: "center",
      width: 20,
      excelType: "number",
      getValue: (r) => r.sisaStok,
    },
    {
      id: "batasMinimum",
      header: "Batas Min",
      align: "center",
      width: 20,
      excelType: "number",
      getValue: (r) => r.batasMinimum,
    },
    {
      id: "kedaluwarsaStr",
      header: "Kedaluwarsa",
      align: "center",
      width: 26,
      excelType: "string",
      getValue: (r) => r.kedaluwarsaStr,
    },
    {
      id: "statusGabungan",
      header: "Kondisi / Status",
      align: "center",
      width: 32,
      excelType: "string",
      getValue: (r) => r.statusGabungan,
    },
  ],
  async ambilData(
    filter: LaporanFilter,
    options?: { limit?: number; skip?: number },
  ): Promise<LaporanDataResult<StokObatRow>> {
    const periode = selesaikanPeriodeLaporan(filter);
    const today = getTodayJakartaYmd();

    const [batches, totalRows] = await Promise.all([
      prisma.stockBatch.findMany({
        where: {
          medicine: { aktif: true },
        },
        select: {
          id: true,
          jumlahSisa: true,
          kedaluwarsa: true,
          medicine: {
            select: {
              nama: true,
              satuan: true,
              batasMinimum: true,
            },
          },
        },
        orderBy: [
          { medicine: { nama: "asc" } },
          { kedaluwarsa: "asc" },
        ],
        skip: options?.skip,
        take: options?.limit,
      }),
      prisma.stockBatch.count({
        where: { medicine: { aktif: true } },
      }),
    ]);

    let menipisCount = 0;
    let edCount = 0;
    let hampirEdCount = 0;

    const rows: StokObatRow[] = [];

    for (const b of batches) {
      const med = b.medicine;
      const stStok = statusStok(b.jumlahSisa, med.batasMinimum);
      const stEd = statusKedaluwarsa(b.kedaluwarsa, today);

      if (stStok === "menipis" || stStok === "habis") menipisCount++;
      if (stEd === "kedaluwarsa") edCount++;
      else if (stEd === "hampir") hampirEdCount++;

      // Filter status jika dipilih
      if (filter.status === "menipis" && stStok === "aman") continue;
      if (filter.status === "kedaluwarsa" && stEd !== "kedaluwarsa") continue;
      if (
        filter.status === "perhatian" &&
        stStok === "aman" &&
        stEd === "aman"
      ) {
        continue;
      }

      let kedStr = "-";
      if (b.kedaluwarsa) {
        kedStr = b.kedaluwarsa.toISOString().split("T")[0];
      }

      let statusGabungan = "Aman";
      if (stEd === "kedaluwarsa") statusGabungan = "Kedaluwarsa";
      else if (stEd === "hampir") statusGabungan = "Hampir ED (<= 30 hari)";
      else if (stStok === "habis") statusGabungan = "Stok Habis";
      else if (stStok === "menipis") statusGabungan = "Stok Menipis";

      rows.push({
        id: b.id,
        namaObat: med.nama,
        satuan: med.satuan,
        sisaStok: b.jumlahSisa,
        batasMinimum: med.batasMinimum,
        kedaluwarsaStr: kedStr,
        statusStokLabel: stStok.toUpperCase(),
        statusKedaluwarsaLabel: stEd.toUpperCase(),
        statusGabungan,
      });
    }

    const cards = [
      {
        label: "Total Batch Aktif",
        value: totalRows,
        detail: "Seluruh persediaan obat aktif",
        warna: "teal" as const,
      },
      {
        label: "Stok Menipis / Habis",
        value: menipisCount,
        detail: "<= Batas minimum",
        warna: menipisCount > 0 ? ("warning" as const) : ("neutral" as const),
      },
      {
        label: "Hampir / Telah Kedaluwarsa",
        value: `${hampirEdCount} hampir | ${edCount} ED`,
        detail: "Perlu ditindaklanjuti",
        warna: edCount > 0 ? ("danger" as const) : ("neutral" as const),
      },
    ];

    return { rows, totalRows, cards, periode };
  },
};
