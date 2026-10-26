import { Prisma, type JenisKunjungan } from "@/generated/prisma/client";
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
  anc: number;
  imunisasi: number;
  kb: number;
  umum: number;
}

export interface JanjiItem {
  id: string;
  patientId: string;
  jenis: JenisKunjungan | null;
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
 * Mengambil daftar janji temu pada tanggal tertentu dengan filter status, filter jenis, dan paginasi (10 per halaman).
 */
export async function getJadwalJanji(options?: {
  tanggal?: string;
  status?: string;
  jenis?: string;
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

  const jenisRaw = options?.jenis?.toUpperCase();
  const jenisFilter =
    jenisRaw && jenisRaw !== "SEMUA"
      ? (jenisRaw as JenisKunjungan)
      : undefined;

  const whereFilter: Prisma.AppointmentWhereInput = {
    tanggal: dTanggal,
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(jenisFilter ? { jenis: jenisFilter } : {}),
  };

  // 1. Ambil setting, penutupan, hitungan terisi, hitungan menunggu, data janji, dan grup per jenis
  const [setting, closure, terisiCount, menungguCount, total, items, countsByJenis] =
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
        where: whereFilter,
      }),
      prisma.appointment.findMany({
        where: whereFilter,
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
      prisma.appointment.groupBy({
        by: ["jenis"],
        where: {
          tanggal: dTanggal,
        },
        _count: {
          id: true,
        },
      }),
    ]);

  let anc = 0;
  let imunisasi = 0;
  let kb = 0;
  let umum = 0;
  for (const c of countsByJenis) {
    if (c.jenis === "ANC") anc = c._count.id;
    else if (c.jenis === "IMUNISASI") imunisasi = c._count.id;
    else if (c.jenis === "KB") kb = c._count.id;
    else if (c.jenis === "UMUM") umum = c._count.id;
  }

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
    anc,
    imunisasi,
    kb,
    umum,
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

export {
  getKontrolTerjadwal,
  type KontrolTerjadwalItem,
  type KontrolTerjadwalResult,
} from "./jadwal-kontrol";
