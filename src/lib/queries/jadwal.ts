import {
  Prisma,
  type JenisKunjungan,
  type StatusBooking,
} from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import {
  parsePureUtcDate,
  formatUtcToYmd,
  getTodayJakartaYmd,
} from "@/lib/pregnancy";
import { getClinicSetting } from "@/lib/queries/pengaturan";
import { parseHariBukaSet } from "@/lib/booking/aturan";
import { tutupJanjiLampau } from "@/lib/queries/booking-penutupan";

export interface RingkasanJadwalHari {
  tanggal: string;
  kuotaHarian: number;
  terkonfirmasi: number;
  menunggu: number;
  isLampau: boolean;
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
  urutanTunggu?: number;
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
 * Menutup janji lampau secara otomatis di awal pemanggilan.
 */
export async function getJadwalJanji(options?: {
  tanggal?: string;
  status?: string;
  jenis?: string;
  page?: number;
  limit?: number;
}): Promise<JadwalJanjiResult> {
  await tutupJanjiLampau();

  const page = Math.max(1, options?.page || 1);
  const limit = Math.max(1, options?.limit || 10);
  const skip = (page - 1) * limit;

  const todayYmd = getTodayJakartaYmd();
  const tanggalStr = options?.tanggal || todayYmd;
  const dTanggal = parsePureUtcDate(tanggalStr);
  const ymd = formatUtcToYmd(dTanggal);
  const isLampau = ymd < todayYmd;

  const statusRaw = options?.status?.toUpperCase();
  const statusFilter =
    statusRaw && statusRaw !== "SEMUA"
      ? (statusRaw as StatusBooking)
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

  // 1. Ambil setting, penutupan, data janji halaman ini, urutan antrean MENUNGGU, dan agregasi status+jenis
  const [setting, closure, items, waitingIds, countsByStatusJenis] = await Promise.all([
    getClinicSetting(),
    prisma.clinicClosure?.findUnique
      ? prisma.clinicClosure.findUnique({
          where: { tanggal: dTanggal },
          select: { alasan: true },
        })
      : Promise.resolve(null),
    prisma.appointment.findMany({
      where: whereFilter,
      select: {
        id: true,
        patientId: true,
        jenis: true,
        tanggal: true,
        keluhan: true,
        status: true,
        alasanTolak: true,
        createdAt: true,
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
    prisma.appointment.findMany({
      where: {
        tanggal: dTanggal,
        status: "MENUNGGU",
      },
      orderBy: {
        createdAt: "asc",
      },
      select: {
        id: true,
      },
    }),
    prisma.appointment.groupBy({
      by: ["status", "jenis"],
      where: {
        tanggal: dTanggal,
      },
      _count: {
        id: true,
      },
    }),
  ]);

  const waitingRankMap = new Map<string, number>();
  waitingIds.forEach((w, idx) => {
    waitingRankMap.set(w.id, idx + 1);
  });

  let terkonfirmasiCount = 0;
  let menungguCount = 0;
  let total = 0;
  let anc = 0;
  let imunisasi = 0;
  let kb = 0;
  let umum = 0;

  for (const c of countsByStatusJenis) {
    const jml = c._count.id;
    if (c.status === "DIKONFIRMASI" || c.status === "SELESAI") {
      terkonfirmasiCount += jml;
    }
    if (c.status === "MENUNGGU") {
      menungguCount += jml;
    }
    if (c.jenis === "ANC") anc += jml;
    else if (c.jenis === "IMUNISASI") imunisasi += jml;
    else if (c.jenis === "KB") kb += jml;
    else if (c.jenis === "UMUM") umum += jml;

    const matchStatus = !statusFilter || c.status === statusFilter;
    const matchJenis = !jenisFilter || c.jenis === jenisFilter;
    if (matchStatus && matchJenis) {
      total += jml;
    }
  }

  const rawDay = dTanggal.getUTCDay();
  const isoDay = rawDay === 0 ? 7 : rawDay;
  const isLiburMingguan = !parseHariBukaSet(setting.hariBuka).has(isoDay);

  const ringkasan: RingkasanJadwalHari = {
    tanggal: ymd,
    kuotaHarian: setting.kuotaHarian,
    terkonfirmasi: terkonfirmasiCount,
    menunggu: menungguCount,
    isLampau,
    isTutup: Boolean(closure),
    alasanTutup: closure?.alasan,
    isLiburMingguan,
    anc,
    imunisasi,
    kb,
    umum,
  };

  const mappedItems: JanjiItem[] = items.map((it) => ({
    ...it,
    urutanTunggu: it.status === "MENUNGGU" ? waitingRankMap.get(it.id) : undefined,
  }));

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return {
    items: mappedItems,
    total,
    page,
    totalPages,
    ringkasan,
  };
}

export {
  getKontrolTerjadwal,
  type KontrolTerjadwalResult,
} from "./jadwal-kontrol";
