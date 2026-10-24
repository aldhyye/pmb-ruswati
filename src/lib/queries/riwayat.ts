import { prisma } from "@/lib/prisma";
import { hitungPaginasi, parseHalaman, parseUkuran, UKURAN_HALAMAN, type PaginasiResult } from "@/lib/paginasi";
import { rentangTanggalMurni } from "@/lib/periode";
import type { TimelineRecordItem } from "@/components/patient/timeline/types";
import { serializePatientRecords } from "@/app/bidan/pasien/[id]/_components/record-serializer";

export type FilterJenisKunjungan = "SEMUA" | "ANC" | "IMUNISASI" | "KB" | "UMUM";

export interface GetPatientRecordsInput {
  patientId: string;
  halaman?: number | string | null;
  ukuran?: number | string | null;
  jenis?: FilterJenisKunjungan | string | null;
  dari?: string;
  sampai?: string;
}

export interface RecordsMonthGroup {
  bulanTahun: string;
  records: TimelineRecordItem[];
}

export interface PatientRecordsResult {
  records: TimelineRecordItem[];
  groups: RecordsMonthGroup[];
  total: number;
  paginasi: PaginasiResult;
}

/**
 * Format Date atau string tanggal ke judul bulan Indonesia, misal "Oktober 2026".
 */
export function formatBulanTahunIndo(dateInput: Date | string): string {
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  return new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(d);
}

/**
 * Mengelompokkan riwayat kunjungan berdasarkan bulan tahun.
 */
export function groupRecordsByMonth(
  records: TimelineRecordItem[],
): RecordsMonthGroup[] {
  const groupMap = new Map<string, TimelineRecordItem[]>();

  for (const rec of records) {
    const key = formatBulanTahunIndo(rec.tanggal);
    const existing = groupMap.get(key);
    if (existing) {
      existing.push(rec);
    } else {
      groupMap.set(key, [rec]);
    }
  }

  const groups: RecordsMonthGroup[] = [];
  groupMap.forEach((groupRecords, bulanTahun) => {
    groups.push({ bulanTahun, records: groupRecords });
  });

  return groups;
}

/**
 * Kueri riwayat kunjungan pasien dengan paginasi server-side dan filter.
 */
export async function getPatientRecordsHistory({
  patientId,
  halaman = 1,
  ukuran = UKURAN_HALAMAN,
  jenis,
  dari,
  sampai,
}: GetPatientRecordsInput): Promise<PatientRecordsResult> {
  const whereJenis =
    jenis && jenis !== "SEMUA" && ["ANC", "IMUNISASI", "KB", "UMUM"].includes(jenis)
      ? (jenis as "ANC" | "IMUNISASI" | "KB" | "UMUM")
      : undefined;

  const tanggalFilter = rentangTanggalMurni(dari, sampai);

  const whereClause = {
    patientId,
    ...(whereJenis ? { jenis: whereJenis } : {}),
    ...(tanggalFilter.gte || tanggalFilter.lte
      ? {
          tanggal: {
            ...(tanggalFilter.gte ? { gte: tanggalFilter.gte } : {}),
            ...(tanggalFilter.lte ? { lte: tanggalFilter.lte } : {}),
          },
        }
      : {}),
  };

  const total = await prisma.medicalRecord.count({ where: whereClause });
  const paginasi = hitungPaginasi({ total, halaman, ukuran });

  const rawRecords = await prisma.medicalRecord.findMany({
    where: whereClause,
    orderBy: { tanggal: "desc" },
    skip: paginasi.skip,
    take: paginasi.take,
    select: {
      id: true,
      jenis: true,
      tanggal: true,
      keluhan: true,
      tindakan: true,
      catatan: true,
      anc: {
        select: {
          hpht: true,
          hpl: true,
          usiaKehamilanMinggu: true,
          sistolik: true,
          diastolik: true,
          beratBadanKg: true,
          tinggiBadanCm: true,
          lilaCm: true,
          statusTd: true,
          tinggiFundusCm: true,
          djj: true,
        },
      },
      imunisasi: {
        select: {
          beratBadanKg: true,
          tinggiBadanCm: true,
          lingkarKepalaCm: true,
          tanggalBerikutnya: true,
          doses: {
            select: {
              id: true,
              jenisVaksin: true,
              dosisKe: true,
            },
          },
        },
      },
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
      umum: {
        select: {
          sistolik: true,
          diastolik: true,
          suhuC: true,
          nadi: true,
          napas: true,
          beratBadanKg: true,
          diagnosis: true,
        },
      },
      obat: {
        select: {
          id: true,
          medicineId: true,
          namaObat: true,
          jumlah: true,
          aturanPakai: true,
        },
      },
    },
  });

  const records = serializePatientRecords(rawRecords);
  const groups = groupRecordsByMonth(records);

  return {
    records,
    groups,
    total,
    paginasi,
  };
}

/**
 * Kueri riwayat tumbuh kembang pasien (kunjungan Imunisasi) dengan paginasi.
 */
export async function getPatientGrowthHistory(
  patientId: string,
  halaman: number | string = 1,
  ukuran: number | string = UKURAN_HALAMAN,
  dari?: string,
  sampai?: string,
) {
  const pageNum = parseHalaman(halaman);
  const pageSize = parseUkuran(ukuran, UKURAN_HALAMAN);
  const tanggalFilter = rentangTanggalMurni(dari, sampai);

  const whereClause = {
    patientId,
    jenis: "IMUNISASI" as const,
    imunisasi: { isNot: null },
    ...(tanggalFilter.gte || tanggalFilter.lte
      ? {
          tanggal: {
            ...(tanggalFilter.gte ? { gte: tanggalFilter.gte } : {}),
            ...(tanggalFilter.lte ? { lte: tanggalFilter.lte } : {}),
          },
        }
      : {}),
  };

  const [total, rawRecords] = await Promise.all([
    prisma.medicalRecord.count({ where: whereClause }),
    prisma.medicalRecord.findMany({
      where: whereClause,
      orderBy: { tanggal: "desc" },
      skip: (pageNum - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        tanggal: true,
        imunisasi: {
          select: {
            beratBadanKg: true,
            tinggiBadanCm: true,
            lingkarKepalaCm: true,
            tanggalBerikutnya: true,
            doses: {
              select: {
                jenisVaksin: true,
                dosisKe: true,
              },
            },
          },
        },
      },
    }),
  ]);

  const paginasi = hitungPaginasi({ total, halaman, ukuran });

  const growthRecords = rawRecords.map((r) => ({
    id: r.id,
    tanggal: r.tanggal,
    beratBadanKg: r.imunisasi?.beratBadanKg ? Number(r.imunisasi.beratBadanKg) : null,
    tinggiBadanCm: r.imunisasi?.tinggiBadanCm ? Number(r.imunisasi.tinggiBadanCm) : null,
    lingkarKepalaCm: r.imunisasi?.lingkarKepalaCm ? Number(r.imunisasi.lingkarKepalaCm) : null,
    tanggalBerikutnya: r.imunisasi?.tanggalBerikutnya,
    doses: r.imunisasi?.doses || [],
  }));

  return {
    growthRecords,
    total,
    paginasi,
  };
}

/**
 * Kueri riwayat kehamilan pasien:
 * Tampilkan semua bila <= 10; bila > 10, paginasi UKURAN_HALAMAN per halaman.
 */
export async function getPatientPregnancyHistory(
  patientId: string,
  halaman = 1,
) {
  const total = await prisma.pregnancyHistory.count({
    where: { patientId },
  });

  const shouldPaginate = total > UKURAN_HALAMAN;
  const ukuran = UKURAN_HALAMAN;
  const paginasi = hitungPaginasi({ total, halaman, ukuran });

  const histories = await prisma.pregnancyHistory.findMany({
    where: { patientId },
    orderBy: { tahun: "asc" },
    skip: shouldPaginate ? paginasi.skip : 0,
    take: shouldPaginate ? paginasi.take : undefined,
  });

  return {
    histories,
    total,
    paginasi,
    shouldPaginate,
  };
}
