import { prisma } from "@/lib/prisma";
import { formatNomorRm } from "@/lib/nomor-rm";
import { formatTanggalLengkapWib } from "@/lib/waktu-wib";
import { selesaikanPeriodeLaporan } from "../periode";
import type { LaporanDefinisi, LaporanFilter, LaporanDataResult } from "../types";

export interface JanjiRow {
  id: string;
  tanggalJanjiStr: string;
  tanggalRaw: Date;
  noRm: string;
  namaPasien: string;
  telepon: string;
  layanan: string;
  status: string;
  keluhan: string;
  waktuPengajuanStr: string;
}

export const laporanJanji: LaporanDefinisi<JanjiRow> = {
  id: "janji",
  judul: "Janji Kunjungan",
  judulDokumen: "LAPORAN ANTREAN DAN JANJI TEMU PASIEN",
  deskripsi:
    "Rekapitulasi booking janji kunjungan pasien per status konfirmasi dan jenis layanan",
  kategori: "Administrasi",
  iconName: "CalendarClock",
  filterFields: [
    {
      name: "status",
      label: "Status Janji",
      options: [
        { value: "", label: "Semua Status" },
        { value: "MENUNGGU", label: "Menunggu Konfirmasi" },
        { value: "DIKONFIRMASI", label: "Dikonfirmasi" },
        { value: "SELESAI", label: "Selesai" },
        { value: "BATAL", label: "Dibatalkan" },
        { value: "DITOLAK", label: "Ditolak" },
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
      id: "tanggalJanjiStr",
      header: "Tgl Janji",
      align: "center",
      width: 24,
      excelType: "string",
      getValue: (r) => r.tanggalJanjiStr,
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
      id: "telepon",
      header: "Telepon",
      width: 24,
      excelType: "string",
      getValue: (r) => r.telepon,
    },
    {
      id: "layanan",
      header: "Layanan",
      align: "center",
      width: 20,
      excelType: "string",
      getValue: (r) => r.layanan,
    },
    {
      id: "status",
      header: "Status",
      align: "center",
      width: 22,
      excelType: "string",
      getValue: (r) => r.status,
    },
    {
      id: "keluhan",
      header: "Keluhan / Alasan",
      width: 44,
      excelType: "string",
      getValue: (r) => r.keluhan,
    },
    {
      id: "waktuPengajuanStr",
      header: "Diajukan Pada",
      align: "center",
      width: 26,
      excelType: "string",
      getValue: (r) => r.waktuPengajuanStr,
    },
  ],
  async ambilData(
    filter: LaporanFilter,
    options?: { limit?: number; skip?: number },
  ): Promise<LaporanDataResult<JanjiRow>> {
    const periode = selesaikanPeriodeLaporan(filter);

    const where: NonNullable<Parameters<typeof prisma.appointment.findMany>[0]>["where"] = {
      tanggal: {
        gte: new Date(periode.dari),
        lte: new Date(periode.sampai),
      },
    };

    if (filter.status) {
      where.status = filter.status as unknown as import("@/generated/prisma/client").StatusBooking;
    }

    const [appointments, totalRows] = await Promise.all([
      prisma.appointment.findMany({
        where,
        orderBy: { tanggal: "asc" },
        skip: options?.skip,
        take: options?.limit,
        select: {
          id: true,
          tanggal: true,
          jenis: true,
          status: true,
          keluhan: true,
          alasanTolak: true,
          createdAt: true,
          patient: {
            select: {
              rmSeq: true,
              nama: true,
              telepon: true,
            },
          },
        },
      }),
      prisma.appointment.count({ where }),
    ]);

    let menungguCount = 0;
    let konfirmasiCount = 0;
    let selesaiCount = 0;
    let batalTolakCount = 0;

    const rows: JanjiRow[] = appointments.map((a) => {
      if (a.status === "MENUNGGU") menungguCount++;
      else if (a.status === "DIKONFIRMASI") konfirmasiCount++;
      else if (a.status === "SELESAI") selesaiCount++;
      else batalTolakCount++;

      const dStr = a.tanggal.toISOString().split("T")[0];
      const createdStr = formatTanggalLengkapWib(a.createdAt);

      const statusMap: Record<string, string> = {
        MENUNGGU: "Menunggu",
        DIKONFIRMASI: "Dikonfirmasi",
        SELESAI: "Selesai",
        BATAL: "Batal",
        DITOLAK: "Ditolak",
      };

      return {
        id: a.id,
        tanggalJanjiStr: dStr,
        tanggalRaw: a.tanggal,
        noRm: formatNomorRm(a.patient.rmSeq),
        namaPasien: a.patient.nama,
        telepon: a.patient.telepon || "-",
        layanan: a.jenis || "Kunjungan",
        status: statusMap[a.status] || a.status,
        keluhan: a.alasanTolak ? `Ditolak: ${a.alasanTolak}` : a.keluhan || "-",
        waktuPengajuanStr: createdStr.split(", ")[1] || createdStr,
      };
    });

    const cards = [
      {
        label: "Total Janji Temu",
        value: totalRows,
        detail: `Periode ${periode.label}`,
        warna: "teal" as const,
      },
      {
        label: "Selesai",
        value: selesaiCount,
        detail: "Pelayanan telah selesai",
        warna: "success" as const,
      },
      {
        label: "Menunggu / Konfirmasi",
        value: `${menungguCount} mgg | ${konfirmasiCount} fix`,
        detail: "Jadwal booking",
        warna: menungguCount > 0 ? ("warning" as const) : ("neutral" as const),
      },
      {
        label: "Batal / Ditolak",
        value: batalTolakCount,
        detail: "Tidak terlaksana",
        warna: "neutral" as const,
      },
    ];

    return { rows, totalRows, cards, periode };
  },
};
