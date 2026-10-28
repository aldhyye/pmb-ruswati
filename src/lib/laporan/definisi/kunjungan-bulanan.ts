import { prisma } from "@/lib/prisma";
import { formatNomorRm } from "@/lib/nomor-rm";
import { kategoriUmur } from "@/lib/kategori-umur";
import { hitungUsia, formatUsia } from "@/lib/usia";
import { formatTanggalLengkapWib } from "@/lib/waktu-wib";
import { selesaikanPeriodeLaporan } from "../periode";
import type { JenisKunjungan } from "@/generated/prisma/client";
import type { LaporanDefinisi, LaporanFilter, LaporanDataResult } from "../types";

export interface KunjunganRow {
  id: string;
  tanggalStr: string;
  tanggalRaw: Date;
  noRm: string;
  namaPasien: string;
  usiaLabel: string;
  kategoriLabel: string;
  jenisLayanan: string;
  statusPasien: "Baru" | "Lama";
  keluhanTindakan: string;
}

export const laporanKunjunganBulanan: LaporanDefinisi<KunjunganRow> = {
  id: "kunjungan-bulanan",
  judul: "Kunjungan Bulanan",
  judulDokumen: "LAPORAN PELAYANAN KUNJUNGAN PASIEN",
  deskripsi:
    "Ringkasan per jenis layanan, kategori usia, dan jumlah pasien baru atau lama",
  kategori: "Pelayanan",
  iconName: "Calendar",
  filterFields: [
    {
      name: "jenisLayanan",
      label: "Layanan",
      options: [
        { value: "", label: "Semua Layanan" },
        { value: "ANC", label: "ANC (Kehamilan)" },
        { value: "IMUNISASI", label: "Imunisasi" },
        { value: "KB", label: "KB" },
        { value: "UMUM", label: "Umum" },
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
      getValue: () => 0, // diisi indeks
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
      width: 38,
      excelType: "string",
      getValue: (r) => r.namaPasien,
    },
    {
      id: "usiaLabel",
      header: "Usia",
      width: 22,
      excelType: "string",
      getValue: (r) => r.usiaLabel,
    },
    {
      id: "jenisLayanan",
      header: "Layanan",
      align: "center",
      width: 20,
      excelType: "string",
      getValue: (r) => r.jenisLayanan,
    },
    {
      id: "statusPasien",
      header: "Status Pasien",
      align: "center",
      width: 22,
      excelType: "string",
      getValue: (r) => r.statusPasien,
    },
    {
      id: "keluhanTindakan",
      header: "Tindakan / Keluhan",
      width: 50,
      excelType: "string",
      getValue: (r) => r.keluhanTindakan,
    },
  ],
  async ambilData(
    filter: LaporanFilter,
    options?: { limit?: number; skip?: number },
  ): Promise<LaporanDataResult<KunjunganRow>> {
    const periode = selesaikanPeriodeLaporan(filter);

    const where: NonNullable<Parameters<typeof prisma.medicalRecord.findMany>[0]>["where"] = {
      tanggal: {
        gte: periode.awalUtc,
        lt: periode.akhirUtc,
      },
    };

    if (filter.jenisLayanan) {
      where.jenis = filter.jenisLayanan as JenisKunjungan;
    }

    const [records, totalRows] = await Promise.all([
      prisma.medicalRecord.findMany({
        where,
        orderBy: { tanggal: "asc" },
        skip: options?.skip,
        take: options?.limit,
        select: {
          id: true,
          tanggal: true,
          jenis: true,
          keluhan: true,
          tindakan: true,
          patient: {
            select: {
              id: true,
              rmSeq: true,
              nama: true,
              tanggalLahir: true,
            },
          },
        },
      }),
      prisma.medicalRecord.count({ where }),
    ]);

    // Dapatkan tanggal kunjungan pertama per pasien untuk menentukan status Baru/Lama
    const patientIds = Array.from(new Set(records.map((r) => r.patient.id)));
    const firstVisits =
      patientIds.length > 0
        ? await prisma.medicalRecord.groupBy({
            by: ["patientId"],
            _min: { tanggal: true },
            where: { patientId: { in: patientIds } },
          })
        : [];
    const firstVisitMap = new Map<string, Date>();
    firstVisits.forEach((fv) => {
      if (fv._min.tanggal) firstVisitMap.set(fv.patientId, fv._min.tanggal);
    });

    let baruCount = 0;
    let lamaCount = 0;
    let ancCount = 0;
    let imunisasiCount = 0;
    let kbCount = 0;
    let umumCount = 0;

    const rows: KunjunganRow[] = records.map((r) => {
      const firstDate = firstVisitMap.get(r.patient.id);
      const isBaru = firstDate ? r.tanggal.getTime() <= firstDate.getTime() : true;
      if (isBaru) baruCount++;
      else lamaCount++;

      if (r.jenis === "ANC") ancCount++;
      else if (r.jenis === "IMUNISASI") imunisasiCount++;
      else if (r.jenis === "KB") kbCount++;
      else if (r.jenis === "UMUM") umumCount++;

      const usia = hitungUsia(r.patient.tanggalLahir, r.tanggal);
      const kat = kategoriUmur(r.patient.tanggalLahir, r.tanggal);

      const dStr = formatTanggalLengkapWib(r.tanggal);
      const deskripsiKeluhan = [r.keluhan, r.tindakan]
        .filter(Boolean)
        .join(" | ");

      return {
        id: r.id,
        tanggalStr: dStr.split(", ")[1] || dStr,
        tanggalRaw: r.tanggal,
        noRm: formatNomorRm(r.patient.rmSeq),
        namaPasien: r.patient.nama,
        usiaLabel: formatUsia(usia),
        kategoriLabel: kat.toUpperCase(),
        jenisLayanan: r.jenis,
        statusPasien: isBaru ? "Baru" : "Lama",
        keluhanTindakan: deskripsiKeluhan || "-",
      };
    });

    const cards = [
      {
        label: "Total Kunjungan",
        value: totalRows,
        detail: `Periode ${periode.label}`,
        warna: "teal" as const,
      },
      {
        label: "Pasien Baru",
        value: baruCount,
        detail: "Kunjungan pertama kali",
        warna: "success" as const,
      },
      {
        label: "Pasien Lama",
        value: lamaCount,
        detail: "Kunjungan ulangan",
        warna: "neutral" as const,
      },
      {
        label: "Sebaran Layanan",
        value: `ANC: ${ancCount} | KB: ${kbCount}`,
        detail: `Imunisasi: ${imunisasiCount} | Umum: ${umumCount}`,
        warna: "neutral" as const,
      },
    ];

    return {
      rows,
      totalRows,
      cards,
      periode,
    };
  },
};
