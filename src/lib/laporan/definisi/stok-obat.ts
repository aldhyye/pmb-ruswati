import { prisma } from "@/lib/prisma";
import {
  hitungStokTersedia,
  statusStok,
  statusKedaluwarsa,
} from "@/lib/stok";
import { getTodayJakartaYmd } from "@/lib/periode";
import { selesaikanPeriodeLaporan } from "../periode";
import type {
  LaporanDefinisi,
  LaporanFilter,
  LaporanDataResult,
  RingkasanCard,
} from "../types";

export interface StokObatRow {
  id: string;
  namaObat: string;
  satuan: string;
  sisaStok: number;
  totalObat: number;
  batasMinimum: number;
  kedaluwarsaStr: string;
  statusStokLabel: string;
  statusKedaluwarsaLabel: string;
  statusGabungan: string;
}

export interface MedicineDenganBatchInput {
  id: string;
  nama: string;
  satuan: string;
  batasMinimum: number;
  batches: Array<{
    id: string;
    jumlahSisa: number;
    kedaluwarsa: Date | null;
  }>;
}

function lolosFilterStatus(
  statusFilter: string | undefined,
  stStok: "habis" | "menipis" | "aman",
  stEd: "kedaluwarsa" | "hampir" | "aman",
): boolean {
  if (statusFilter === "menipis") return stStok !== "aman";
  if (statusFilter === "kedaluwarsa") return stEd === "kedaluwarsa";
  if (statusFilter === "perhatian") return stStok !== "aman" || stEd !== "aman";
  return true;
}

/**
 * Mengolah daftar obat aktif beserta batch-nya menjadi baris laporan stok obat
 * dan kartu ringkasan berbasis per obat (bukan per batch).
 */
export function olahDataStokObat(
  medicines: MedicineDenganBatchInput[],
  filter: LaporanFilter,
  today: string,
): { rows: StokObatRow[]; cards: RingkasanCard[] } {
  let obatMenipisAtauHabisCount = 0;
  let obatEdCount = 0;
  let obatHampirEdCount = 0;

  const rows: StokObatRow[] = [];

  for (const med of medicines) {
    const totalObat = med.batches.reduce((sum, b) => sum + b.jumlahSisa, 0);
    const stokTersedia = hitungStokTersedia(med.batches, today);
    const stStok = statusStok(stokTersedia, med.batasMinimum);

    if (stStok === "menipis" || stStok === "habis") {
      obatMenipisAtauHabisCount++;
    }

    const batchesBerstok = med.batches.filter((b) => b.jumlahSisa > 0);

    // Obat dengan total stok 0 tampil satu baris "Stok Habis"
    if (totalObat === 0 || batchesBerstok.length === 0) {
      if (lolosFilterStatus(filter.status, "habis", "aman")) {
        rows.push({
          id: med.id,
          namaObat: med.nama,
          satuan: med.satuan,
          sisaStok: 0,
          totalObat: 0,
          batasMinimum: med.batasMinimum,
          kedaluwarsaStr: "-",
          statusStokLabel: "HABIS",
          statusKedaluwarsaLabel: "AMAN",
          statusGabungan: "Stok Habis",
        });
      }
      continue;
    }

    let obatPunyaEd = false;
    let obatPunyaHampirEd = false;

    for (const b of batchesBerstok) {
      const stEd = statusKedaluwarsa(b.kedaluwarsa, today);
      if (stEd === "kedaluwarsa") obatPunyaEd = true;
      else if (stEd === "hampir") obatPunyaHampirEd = true;

      if (!lolosFilterStatus(filter.status, stStok, stEd)) continue;

      const kedStr = b.kedaluwarsa
        ? b.kedaluwarsa.toISOString().split("T")[0]
        : "-";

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
        totalObat,
        batasMinimum: med.batasMinimum,
        kedaluwarsaStr: kedStr,
        statusStokLabel: stStok.toUpperCase(),
        statusKedaluwarsaLabel: stEd.toUpperCase(),
        statusGabungan,
      });
    }

    if (obatPunyaEd) obatEdCount++;
    if (obatPunyaHampirEd) obatHampirEdCount++;
  }

  const cards: RingkasanCard[] = [
    {
      label: "Total Obat Aktif",
      value: medicines.length,
      detail: "Jenis obat aktif di inventaris",
      warna: "teal",
    },
    {
      label: "Obat Menipis / Habis",
      value: obatMenipisAtauHabisCount,
      detail: "Total stok obat <= batas minimum",
      warna: obatMenipisAtauHabisCount > 0 ? "warning" : "neutral",
    },
    {
      label: "Obat Hampir / Kedaluwarsa",
      value: `${obatHampirEdCount} hampir | ${obatEdCount} ED`,
      detail: "Obat dengan batch perlu ditindaklanjuti",
      warna: obatEdCount > 0 ? "danger" : "neutral",
    },
  ];

  return { rows, cards };
}

export const laporanStokObat: LaporanDefinisi<StokObatRow> = {
  id: "stok-obat",
  judul: "Stok Obat Saat Ini",
  judulDokumen: "LAPORAN INVENTARIS PERSEDIAAN OBAT DAN BATCH",
  deskripsi:
    "Persediaan stok obat per batch, total stok per obat, batas minimum, serta status kedaluwarsa",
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
      width: 56,
      excelType: "string",
      getValue: (r) => r.namaObat,
    },
    {
      id: "satuan",
      header: "Satuan",
      align: "center",
      width: 20,
      excelType: "string",
      getValue: (r) => r.satuan,
    },
    {
      id: "sisaStok",
      header: "Sisa Batch",
      align: "center",
      width: 22,
      excelType: "number",
      getValue: (r) => r.sisaStok,
    },
    {
      id: "totalObat",
      header: "Total Obat",
      align: "center",
      width: 22,
      excelType: "number",
      getValue: (r) => r.totalObat,
    },
    {
      id: "batasMinimum",
      header: "Batas Min",
      align: "center",
      width: 22,
      excelType: "number",
      getValue: (r) => r.batasMinimum,
    },
    {
      id: "kedaluwarsaStr",
      header: "Kedaluwarsa",
      align: "center",
      width: 30,
      excelType: "string",
      getValue: (r) => r.kedaluwarsaStr,
    },
    {
      id: "statusGabungan",
      header: "Kondisi / Status",
      align: "center",
      width: 45,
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

    const medicines = await prisma.medicine.findMany({
      where: { aktif: true },
      orderBy: { nama: "asc" },
      select: {
        id: true,
        nama: true,
        satuan: true,
        batasMinimum: true,
        batches: {
          select: {
            id: true,
            jumlahSisa: true,
            kedaluwarsa: true,
          },
          orderBy: { kedaluwarsa: "asc" },
        },
      },
    });

    const { rows: allRows, cards } = olahDataStokObat(medicines, filter, today);
    const totalRows = allRows.length;

    const skip = options?.skip ?? 0;
    const rows =
      options?.limit !== undefined
        ? allRows.slice(skip, skip + options.limit)
        : skip > 0
        ? allRows.slice(skip)
        : allRows;

    return { rows, totalRows, cards, periode };
  },
};
