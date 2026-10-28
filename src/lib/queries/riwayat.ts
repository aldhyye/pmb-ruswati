import { prisma } from "@/lib/prisma";
import { hitungPaginasi, parseHalaman, parseUkuran, UKURAN_HALAMAN_BARIS, UKURAN_HALAMAN_KARTU, type PaginasiResult } from "@/lib/paginasi";
import { rentangTanggalMurni } from "@/lib/periode";
import type { TimelineRecordItem } from "@/components/patient/timeline/types";
import { serializePatientRecords } from "@/app/bidan/pasien/[id]/_components/record-serializer";

import {
  groupRecordsByMonth,
  type RecordsMonthGroup,
} from "@/lib/riwayat-kelompok";

export {
  getDetailPasienById,
  getPatientPregnancyHistory,
} from "./pasien-detail";

export type FilterJenisKunjungan = "SEMUA" | "ANC" | "IMUNISASI" | "KB" | "UMUM";
export type { RecordsMonthGroup };

export interface GetPatientRecordsInput {
  patientId: string;
  halaman?: number | string | null;
  ukuran?: number | string | null;
  jenis?: FilterJenisKunjungan | string | null;
  dari?: string;
  sampai?: string;
}

export interface PatientRecordsResult {
  records: TimelineRecordItem[];
  groups: RecordsMonthGroup[];
  total: number;
  paginasi: PaginasiResult;
}


/**
 * Kueri riwayat kunjungan pasien dengan paginasi server-side dan filter.
 */
export async function getPatientRecordsHistory({
  patientId,
  halaman = 1,
  ukuran = UKURAN_HALAMAN_KARTU,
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

  const pageNum = parseHalaman(halaman);
  const pageSize = parseUkuran(ukuran, UKURAN_HALAMAN_KARTU);

  const selectFields = {
    id: true,
    jenis: true,
    tanggal: true,
    keluhan: true,
    tindakan: true,
    catatan: true,
    anc: {
      select: {
        hpht: true, hpl: true, usiaKehamilanMinggu: true,
        sistolik: true, diastolik: true, beratBadanKg: true,
        tinggiBadanCm: true, lilaCm: true, statusTd: true,
        tinggiFundusCm: true, djj: true,
      },
    },
    imunisasi: {
      select: {
        beratBadanKg: true, tinggiBadanCm: true,
        lingkarKepalaCm: true, tanggalBerikutnya: true,
        doses: {
          select: { id: true, jenisVaksin: true, dosisKe: true },
        },
      },
    },
    kb: {
      select: {
        metode: true, statusAkseptor: true, sistolik: true,
        diastolik: true, beratBadanKg: true, tanggalKembali: true,
      },
    },
    umum: {
      select: {
        sistolik: true, diastolik: true, suhuC: true,
        nadi: true, napas: true, beratBadanKg: true, diagnosis: true,
      },
    },
    obat: {
      select: {
        id: true,
        medicineId: true,
        namaObat: true,
        jumlah: true,
        aturanPakai: true,
        jumlahKeluar: true,
        medicine: {
          select: { satuan: true },
        },
      },
    },
  } as const;

  const [total, initialRecords] = await Promise.all([
    prisma.medicalRecord.count({ where: whereClause }),
    prisma.medicalRecord.findMany({
      where: whereClause,
      orderBy: { tanggal: "desc" },
      skip: (pageNum - 1) * pageSize,
      take: pageSize,
      select: selectFields,
    }),
  ]);

  const paginasi = hitungPaginasi({ total, halaman, ukuran });

  const rawRecords =
    total > 0 && paginasi.skip !== (pageNum - 1) * pageSize
      ? await prisma.medicalRecord.findMany({
          where: whereClause,
          orderBy: { tanggal: "desc" },
          skip: paginasi.skip,
          take: paginasi.take,
          select: selectFields,
        })
      : initialRecords;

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
  ukuran: number | string = UKURAN_HALAMAN_BARIS,
  dari?: string,
  sampai?: string,
) {
  const pageNum = parseHalaman(halaman);
  const pageSize = parseUkuran(ukuran, UKURAN_HALAMAN_BARIS);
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
