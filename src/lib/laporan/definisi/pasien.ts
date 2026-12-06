import { prisma } from "@/lib/prisma";
import { formatNomorRm } from "@/lib/nomor-rm";
import { hitungUsia, formatUsia } from "@/lib/usia";
import { kategoriUmur } from "@/lib/kategori-umur";
import { formatTanggalLengkapWib } from "@/lib/waktu-wib";
import { selesaikanPeriodeLaporan } from "../periode";
import type { LaporanDefinisi, LaporanFilter, LaporanDataResult } from "../types";

export interface PasienRow {
  id: string;
  noRm: string;
  nama: string;
  jenisKelamin: string;
  tanggalLahirStr: string;
  usia: string;
  kategoriUmur: string;
  namaOrangTua: string;
  alamat: string;
  telepon: string;
  status: string;
  tanggalDaftarStr: string;
}

function formatTanggalPanjang(date: Date): string {
  const lengkap = formatTanggalLengkapWib(date);
  return lengkap.split(", ")[1] || lengkap;
}

export const laporanPasien: LaporanDefinisi<PasienRow> = {
  id: "pasien",
  judul: "Daftar Pasien",
  judulDokumen: "LAPORAN DATA PASIEN TERDAFTAR",
  deskripsi:
    "Rekapitulasi data pasien terdaftar, status keaktifan rekam medis, dan kategori usia",
  kategori: "Administrasi",
  iconName: "Users",
  filterFields: [
    {
      name: "status",
      label: "Status Pasien",
      options: [
        { value: "", label: "Semua Status (Aktif & Nonaktif)" },
        { value: "aktif", label: "Pasien Aktif" },
        { value: "nonaktif", label: "Pasien Nonaktif" },
      ],
    },
  ],
  columns: [
    {
      id: "no",
      header: "No",
      align: "center",
      width: 9,
      excelType: "number",
      getValue: () => 0,
    },
    {
      id: "noRm",
      header: "No. RM",
      align: "center",
      width: 17,
      excelType: "string",
      getValue: (r) => r.noRm,
    },
    {
      id: "nama",
      header: "Nama Pasien",
      width: 34,
      excelType: "string",
      getValue: (r) => r.nama,
    },
    {
      id: "jenisKelamin",
      header: "JK",
      align: "center",
      width: 9,
      excelType: "string",
      getValue: (r) => r.jenisKelamin,
    },
    {
      id: "tanggalLahirStr",
      header: "Tgl Lahir",
      align: "center",
      width: 24,
      excelType: "string",
      getValue: (r) => r.tanggalLahirStr,
    },
    {
      id: "usia",
      header: "Usia",
      width: 19,
      excelType: "string",
      getValue: (r) => r.usia,
    },
    {
      id: "kategoriUmur",
      header: "Kategori Usia",
      align: "center",
      width: 17,
      excelType: "string",
      getValue: (r) => r.kategoriUmur,
    },
    {
      id: "namaOrangTua",
      header: "Nama Orang Tua",
      width: 27,
      excelType: "string",
      getValue: (r) => r.namaOrangTua,
    },
    {
      id: "alamat",
      header: "Alamat / Domisili",
      width: 48,
      excelType: "string",
      getValue: (r) => r.alamat,
    },
    {
      id: "telepon",
      header: "Telepon",
      width: 25,
      excelType: "string",
      getValue: (r) => r.telepon,
    },
    {
      id: "status",
      header: "Status",
      align: "center",
      width: 16,
      excelType: "string",
      getValue: (r) => r.status,
    },
    {
      id: "tanggalDaftarStr",
      header: "Tgl Daftar",
      align: "center",
      width: 24,
      excelType: "string",
      getValue: (r) => r.tanggalDaftarStr,
    },
  ],
  async ambilData(
    filter: LaporanFilter,
    options?: { limit?: number; skip?: number },
  ): Promise<LaporanDataResult<PasienRow>> {
    const periode = selesaikanPeriodeLaporan(filter);

    const where: NonNullable<Parameters<typeof prisma.patient.findMany>[0]>["where"] = {};
    if (filter.status === "aktif") {
      where.aktif = true;
    } else if (filter.status === "nonaktif") {
      where.aktif = false;
    }

    const [patients, totalRows] = await Promise.all([
      prisma.patient.findMany({
        where,
        orderBy: { rmSeq: "asc" },
        skip: options?.skip,
        take: options?.limit,
        select: {
          id: true,
          rmSeq: true,
          nama: true,
          jenisKelamin: true,
          tanggalLahir: true,
          namaOrangTua: true,
          alamat: true,
          telepon: true,
          aktif: true,
          createdAt: true,
        },
      }),
      prisma.patient.count({ where }),
    ]);

    let aktifCount = 0;
    let nonaktifCount = 0;

    const rows: PasienRow[] = [];

    for (const p of patients) {
      if (p.aktif) aktifCount++;
      else nonaktifCount++;

      const usia = hitungUsia(p.tanggalLahir);
      const kat = kategoriUmur(p.tanggalLahir);

      if (filter.kategoriUmur && kat !== filter.kategoriUmur) {
        continue;
      }

      rows.push({
        id: p.id,
        noRm: formatNomorRm(p.rmSeq),
        nama: p.nama,
        jenisKelamin: p.jenisKelamin === "LAKI_LAKI" ? "L" : "P",
        tanggalLahirStr: formatTanggalPanjang(p.tanggalLahir),
        usia: formatUsia(usia),
        kategoriUmur: kat.toUpperCase(),
        namaOrangTua: p.namaOrangTua?.trim() || "-",
        alamat: p.alamat || "-",
        telepon: p.telepon || "-",
        status: p.aktif ? "Aktif" : "Nonaktif",
        tanggalDaftarStr: formatTanggalPanjang(p.createdAt),
      });
    }

    const cards = [
      {
        label: "Total Pasien Terdaftar",
        value: totalRows,
        detail: "Database rekam medis PMB",
        warna: "teal" as const,
      },
      {
        label: "Pasien Aktif",
        value: aktifCount,
        detail: "Dapat melakukan kunjungan",
        warna: "success" as const,
      },
      {
        label: "Pasien Nonaktif",
        value: nonaktifCount,
        detail: "Arsip / pindah domisili",
        warna: nonaktifCount > 0 ? ("warning" as const) : ("neutral" as const),
      },
    ];

    return { rows, totalRows, cards, periode };
  },
};
