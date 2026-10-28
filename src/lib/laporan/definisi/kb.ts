import { prisma } from "@/lib/prisma";
import { formatNomorRm } from "@/lib/nomor-rm";
import { hitungUsia, formatUsia } from "@/lib/usia";
import { formatTanggalLengkapWib } from "@/lib/waktu-wib";
import { selesaikanPeriodeLaporan } from "../periode";
import type { LaporanDefinisi, LaporanFilter, LaporanDataResult } from "../types";

export interface KbRow {
  id: string;
  tanggalStr: string;
  tanggalRaw: Date;
  noRm: string;
  namaAkseptor: string;
  usia: string;
  metode: string;
  statusAkseptor: string;
  tekananDarah: string;
  beratBadanKg: string;
  tanggalKembaliStr: string;
}

export const laporanKb: LaporanDefinisi<KbRow> = {
  id: "kb",
  judul: "Pelayanan Keluarga Berencana (KB)",
  judulDokumen: "LAPORAN PELAYANAN KELUARGA BERENCANA (KB)",
  deskripsi:
    "Pelayanan kontrasepsi per metode, akseptor baru, ulang, ganti cara, dan cabut",
  kategori: "Pelayanan",
  iconName: "ShieldCheck",
  filterFields: [
    {
      name: "status",
      label: "Status Akseptor",
      options: [
        { value: "", label: "Semua Status" },
        { value: "BARU", label: "Akseptor Baru" },
        { value: "ULANG", label: "Akseptor Ulang" },
        { value: "GANTI_CARA", label: "Ganti Cara" },
        { value: "CABUT", label: "Cabut" },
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
      id: "namaAkseptor",
      header: "Nama Akseptor",
      width: 38,
      excelType: "string",
      getValue: (r) => r.namaAkseptor,
    },
    {
      id: "usia",
      header: "Usia",
      width: 20,
      excelType: "string",
      getValue: (r) => r.usia,
    },
    {
      id: "metode",
      header: "Metode KB",
      width: 28,
      excelType: "string",
      getValue: (r) => r.metode,
    },
    {
      id: "statusAkseptor",
      header: "Status",
      align: "center",
      width: 22,
      excelType: "string",
      getValue: (r) => r.statusAkseptor,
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
      excelType: "string",
      getValue: (r) => r.beratBadanKg,
    },
    {
      id: "tanggalKembaliStr",
      header: "Tgl Kembali",
      align: "center",
      width: 24,
      excelType: "string",
      getValue: (r) => r.tanggalKembaliStr,
    },
  ],
  async ambilData(
    filter: LaporanFilter,
    options?: { limit?: number; skip?: number },
  ): Promise<LaporanDataResult<KbRow>> {
    const periode = selesaikanPeriodeLaporan(filter);

    const where: NonNullable<Parameters<typeof prisma.medicalRecord.findMany>[0]>["where"] = {
      jenis: "KB",
      tanggal: {
        gte: periode.awalUtc,
        lt: periode.akhirUtc,
      },
      kb: { isNot: null },
    };

    if (filter.status) {
      where.kb = { is: { statusAkseptor: filter.status as unknown as import("@/generated/prisma/client").StatusAkseptor } };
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
          kb: {
            select: {
              metode: true,
              statusAkseptor: true,
              sistolik: true,
              diastolik: true,
              beratBadanKg: true,
              tanggalKembali: true,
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

    let baruCount = 0;
    let ulangCount = 0;

    const rows: KbRow[] = records.map((r) => {
      const kb = r.kb!;
      const st = kb.statusAkseptor || "ULANG";
      if (st === "BARU") baruCount++;
      else ulangCount++;

      const usia = hitungUsia(r.patient.tanggalLahir, r.tanggal);
      const dStr = formatTanggalLengkapWib(r.tanggal);

      let kembaliStr = "-";
      if (kb.tanggalKembali) {
        kembaliStr = kb.tanggalKembali.toISOString().split("T")[0];
      }

      const tdStr =
        kb.sistolik && kb.diastolik ? `${kb.sistolik}/${kb.diastolik}` : "-";

      return {
        id: r.id,
        tanggalStr: dStr.split(", ")[1] || dStr,
        tanggalRaw: r.tanggal,
        noRm: formatNomorRm(r.patient.rmSeq),
        namaAkseptor: r.patient.nama,
        usia: formatUsia(usia),
        metode: kb.metode,
        statusAkseptor: st.replace("_", " "),
        tekananDarah: tdStr,
        beratBadanKg: kb.beratBadanKg ? `${kb.beratBadanKg}` : "-",
        tanggalKembaliStr: kembaliStr,
      };
    });

    const cards = [
      {
        label: "Total Pelayanan KB",
        value: totalRows,
        detail: `Periode ${periode.label}`,
        warna: "teal" as const,
      },
      {
        label: "Akseptor Baru",
        value: baruCount,
        detail: "Peserta KB baru",
        warna: "success" as const,
      },
      {
        label: "Akseptor Ulang / Ganti",
        value: ulangCount,
        detail: "Kunjungan ulang / ganti cara",
        warna: "neutral" as const,
      },
    ];

    return { rows, totalRows, cards, periode };
  },
};
