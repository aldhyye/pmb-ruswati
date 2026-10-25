import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import {
  parsePureUtcDate,
  formatUtcToYmd,
  getTodayJakartaYmd,
} from "@/lib/pregnancy";
import { getClinicSetting } from "@/lib/queries/pengaturan";
import { parseHariBukaSet } from "@/lib/booking/aturan";

export interface RingkasanJadwalHari {
  tanggal: string;
  kuotaHarian: number;
  terisi: number;
  menunggu: number;
  isTutup: boolean;
  alasanTutup?: string | null;
  isLiburMingguan: boolean;
}

export interface JanjiItem {
  id: string;
  tanggal: Date;
  keluhan: string | null;
  status: string;
  alasanTolak: string | null;
  createdAt: Date;
  patient: {
    id: string;
    nama: string;
    rmSeq: number;
    telepon: string | null;
  };
}

export interface JadwalJanjiResult {
  items: JanjiItem[];
  total: number;
  page: number;
  totalPages: number;
  ringkasan: RingkasanJadwalHari;
}

/**
 * Mengambil daftar janji temu pada tanggal tertentu dengan filter status dan paginasi (10 per halaman).
 */
export async function getJadwalJanji(options?: {
  tanggal?: string;
  status?: string;
  page?: number;
  limit?: number;
}): Promise<JadwalJanjiResult> {
  const page = Math.max(1, options?.page || 1);
  const limit = Math.max(1, options?.limit || 10);
  const skip = (page - 1) * limit;

  const tanggalStr = options?.tanggal || getTodayJakartaYmd();
  const dTanggal = parsePureUtcDate(tanggalStr);
  const ymd = formatUtcToYmd(dTanggal);

  const statusRaw = options?.status?.toUpperCase();
  const statusFilter =
    statusRaw && statusRaw !== "SEMUA"
      ? (statusRaw as Prisma.EnumStatusBookingFilter)
      : undefined;

  // 1. Ambil setting, penutupan, hitungan terisi, hitungan menunggu, dan data janji
  const [setting, closure, terisiCount, menungguCount, total, items] =
    await Promise.all([
      getClinicSetting(),
      prisma.clinicClosure?.findUnique
        ? prisma.clinicClosure.findUnique({ where: { tanggal: dTanggal } })
        : Promise.resolve(null),
      prisma.appointment.count({
        where: {
          tanggal: dTanggal,
          status: { in: ["MENUNGGU", "DIKONFIRMASI"] },
        },
      }),
      prisma.appointment.count({
        where: {
          tanggal: dTanggal,
          status: "MENUNGGU",
        },
      }),
      prisma.appointment.count({
        where: {
          tanggal: dTanggal,
          ...(statusFilter ? { status: statusFilter } : {}),
        },
      }),
      prisma.appointment.findMany({
        where: {
          tanggal: dTanggal,
          ...(statusFilter ? { status: statusFilter } : {}),
        },
        include: {
          patient: {
            select: {
              id: true,
              nama: true,
              rmSeq: true,
              telepon: true,
            },
          },
        },
        orderBy: {
          createdAt: "asc",
        },
        skip,
        take: limit,
      }),
    ]);

  const rawDay = dTanggal.getUTCDay();
  const isoDay = rawDay === 0 ? 7 : rawDay;
  const isLiburMingguan = !parseHariBukaSet(setting.hariBuka).has(isoDay);

  const ringkasan: RingkasanJadwalHari = {
    tanggal: ymd,
    kuotaHarian: setting.kuotaHarian,
    terisi: terisiCount,
    menunggu: menungguCount,
    isTutup: Boolean(closure),
    alasanTutup: closure?.alasan,
    isLiburMingguan,
  };

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return {
    items: items as JanjiItem[],
    total,
    page,
    totalPages,
    ringkasan,
  };
}

export interface KontrolTerjadwalItem {
  recordId: string;
  patientId: string;
  patientNama: string;
  patientRmSeq: number;
  patientTelepon: string | null;
  jenis: "KB" | "IMUNISASI";
  tanggalKontrol: Date;
}

export interface KontrolTerjadwalResult {
  items: KontrolTerjadwalItem[];
  total: number;
  page: number;
  totalPages: number;
}

/**
 * Mengambil daftar kontrol terjadwal (KB & Imunisasi) dalam rentang tanggal.
 * Hanya catatan TERBARU per pasien per jenis yang dihitung.
 */
export async function getKontrolTerjadwal(options?: {
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}): Promise<KontrolTerjadwalResult> {
  const page = Math.max(1, options?.page || 1);
  const limit = Math.max(1, options?.limit || 10);
  const offset = (page - 1) * limit;

  const todayStr = getTodayJakartaYmd();
  const dStart = parsePureUtcDate(options?.startDate || todayStr);

  const defaultEnd = new Date(dStart.getTime() + 7 * 24 * 60 * 60 * 1000);
  const dEnd = parsePureUtcDate(options?.endDate || formatUtcToYmd(defaultEnd));

  const countQuery = Prisma.sql`
    WITH latest_records AS (
      SELECT DISTINCT ON (mr."patientId", mr."jenis")
        mr."id" AS "recordId",
        mr."patientId",
        mr."jenis",
        kb."tanggalKembali" AS "tanggalKembaliKb",
        im."tanggalBerikutnya" AS "tanggalBerikutnyaImunisasi"
      FROM "medical_records" mr
      LEFT JOIN "kb_records" kb ON kb."recordId" = mr."id"
      LEFT JOIN "immunization_records" im ON im."recordId" = mr."id"
      WHERE mr."jenis" IN ('KB', 'IMUNISASI')
      ORDER BY mr."patientId", mr."jenis", mr."tanggal" DESC, mr."createdAt" DESC
    )
    SELECT COUNT(*)::int AS "total"
    FROM latest_records lr
    JOIN "patients" p ON p."id" = lr."patientId"
    WHERE p."aktif" = true
      AND (
        (lr."jenis" = 'KB' AND lr."tanggalKembaliKb" >= ${dStart} AND lr."tanggalKembaliKb" <= ${dEnd})
        OR
        (lr."jenis" = 'IMUNISASI' AND lr."tanggalBerikutnyaImunisasi" >= ${dStart} AND lr."tanggalBerikutnyaImunisasi" <= ${dEnd})
      );
  `;

  const dataQuery = Prisma.sql`
    WITH latest_records AS (
      SELECT DISTINCT ON (mr."patientId", mr."jenis")
        mr."id" AS "recordId",
        mr."patientId",
        mr."jenis",
        kb."tanggalKembali" AS "tanggalKembaliKb",
        im."tanggalBerikutnya" AS "tanggalBerikutnyaImunisasi"
      FROM "medical_records" mr
      LEFT JOIN "kb_records" kb ON kb."recordId" = mr."id"
      LEFT JOIN "immunization_records" im ON im."recordId" = mr."id"
      WHERE mr."jenis" IN ('KB', 'IMUNISASI')
      ORDER BY mr."patientId", mr."jenis", mr."tanggal" DESC, mr."createdAt" DESC
    )
    SELECT 
      lr."recordId",
      lr."patientId",
      p."nama" AS "patientNama",
      p."rmSeq" AS "patientRmSeq",
      p."telepon" AS "patientTelepon",
      lr."jenis",
      COALESCE(lr."tanggalKembaliKb", lr."tanggalBerikutnyaImunisasi") AS "tanggalKontrol"
    FROM latest_records lr
    JOIN "patients" p ON p."id" = lr."patientId"
    WHERE p."aktif" = true
      AND (
        (lr."jenis" = 'KB' AND lr."tanggalKembaliKb" >= ${dStart} AND lr."tanggalKembaliKb" <= ${dEnd})
        OR
        (lr."jenis" = 'IMUNISASI' AND lr."tanggalBerikutnyaImunisasi" >= ${dStart} AND lr."tanggalBerikutnyaImunisasi" <= ${dEnd})
      )
    ORDER BY "tanggalKontrol" ASC, p."nama" ASC
    LIMIT ${limit} OFFSET ${offset};
  `;

  const [countRes, dataRes] = await Promise.all([
    prisma.$queryRaw<[{ total: number }]>(countQuery),
    prisma.$queryRaw<KontrolTerjadwalItem[]>(dataQuery),
  ]);

  const total = Number(countRes[0]?.total || 0);
  const totalPages = Math.max(1, Math.ceil(total / limit));

  return {
    items: dataRes,
    total,
    page,
    totalPages,
  };
}
