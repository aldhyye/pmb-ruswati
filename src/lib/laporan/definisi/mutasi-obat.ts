import { prisma } from "@/lib/prisma";
import { formatTanggalLengkapWib } from "@/lib/waktu-wib";
import { selesaikanPeriodeLaporan } from "../periode";
import type { LaporanDefinisi, LaporanFilter, LaporanDataResult } from "../types";

export interface MutasiObatRow {
  id: string;
  waktuStr: string;
  waktuRaw: Date;
  namaObat: string;
  tipe: "MASUK" | "KELUAR";
  jumlah: number;
  satuan: string;
  alasan: string;
  kedaluwarsaStr: string;
  catatan: string;
}

export const laporanMutasiObat: LaporanDefinisi<MutasiObatRow> = {
  id: "mutasi-obat",
  judul: "Pemakaian dan Mutasi Obat",
  judulDokumen: "LAPORAN PERGERAKAN DAN PEMAKAIAN OBAT",
  deskripsi:
    "Riwayat pergerakan stok keluar masuk obat, alasan mutasi, dan pencatatan penggunaan",
  kategori: "Logistik",
  iconName: "ArrowLeftRight",
  filterFields: [
    {
      name: "tipeStok",
      label: "Tipe Mutasi",
      options: [
        { value: "", label: "Semua Tipe" },
        { value: "MASUK", label: "Barang Masuk" },
        { value: "KELUAR", label: "Barang Keluar" },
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
      id: "waktuStr",
      header: "Tanggal / Jam",
      width: 28,
      excelType: "string",
      getValue: (r) => r.waktuStr,
    },
    {
      id: "namaObat",
      header: "Nama Obat",
      width: 40,
      excelType: "string",
      getValue: (r) => r.namaObat,
    },
    {
      id: "tipe",
      header: "Tipe",
      align: "center",
      width: 18,
      excelType: "string",
      getValue: (r) => r.tipe,
    },
    {
      id: "jumlah",
      header: "Jumlah",
      align: "center",
      width: 18,
      excelType: "number",
      getValue: (r) => r.jumlah,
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
      id: "alasan",
      header: "Alasan Mutasi",
      width: 32,
      excelType: "string",
      getValue: (r) => r.alasan,
    },
    {
      id: "kedaluwarsaStr",
      header: "Kedaluwarsa",
      align: "center",
      width: 22,
      excelType: "string",
      getValue: (r) => r.kedaluwarsaStr,
    },
    {
      id: "catatan",
      header: "Catatan",
      width: 38,
      excelType: "string",
      getValue: (r) => r.catatan,
    },
  ],
  async ambilData(
    filter: LaporanFilter,
    options?: { limit?: number; skip?: number },
  ): Promise<LaporanDataResult<MutasiObatRow>> {
    const periode = selesaikanPeriodeLaporan(filter);

    const where: NonNullable<Parameters<typeof prisma.stockMovement.findMany>[0]>["where"] = {
      createdAt: {
        gte: periode.awalUtc,
        lt: periode.akhirUtc,
      },
    };

    if (filter.tipeStok === "MASUK" || filter.tipeStok === "KELUAR") {
      where.tipe = filter.tipeStok;
    }

    const [movements, totalRows] = await Promise.all([
      prisma.stockMovement.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: options?.skip,
        take: options?.limit,
        select: {
          id: true,
          createdAt: true,
          tipe: true,
          jumlah: true,
          alasan: true,
          kedaluwarsa: true,
          catatan: true,
          medicine: {
            select: {
              nama: true,
              satuan: true,
            },
          },
        },
      }),
      prisma.stockMovement.count({ where }),
    ]);

    let totalMasuk = 0;
    let totalKeluar = 0;
    let pemakaianPasienCount = 0;

    const rows: MutasiObatRow[] = movements.map((m) => {
      if (m.tipe === "MASUK") totalMasuk += m.jumlah;
      else if (m.tipe === "KELUAR") totalKeluar += m.jumlah;

      if (m.alasan === "PEMAKAIAN_PASIEN") pemakaianPasienCount++;

      const dStr = formatTanggalLengkapWib(m.createdAt);

      return {
        id: m.id,
        waktuStr: dStr.split(", ")[1] || dStr,
        waktuRaw: m.createdAt,
        namaObat: m.medicine.nama,
        tipe: m.tipe,
        jumlah: m.jumlah,
        satuan: m.medicine.satuan,
        alasan: m.alasan.replace("_", " "),
        kedaluwarsaStr: m.kedaluwarsa
          ? m.kedaluwarsa.toISOString().split("T")[0]
          : "-",
        catatan: m.catatan || "-",
      };
    });

    const cards = [
      {
        label: "Total Transaksi Mutasi",
        value: totalRows,
        detail: `Periode ${periode.label}`,
        warna: "teal" as const,
      },
      {
        label: "Total Kuantitas Masuk",
        value: totalMasuk,
        detail: "Stok pengadaan / koreksi",
        warna: "success" as const,
      },
      {
        label: "Total Kuantitas Keluar",
        value: totalKeluar,
        detail: `${pemakaianPasienCount} transaksi pemakaian pasien`,
        warna: "neutral" as const,
      },
    ];

    return { rows, totalRows, cards, periode };
  },
};
