import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { parsePureUtcDate, getTodayJakartaYmd } from "@/lib/pregnancy";

export interface ClinicSettingData {
  id: number;
  kuotaHarian: number;
  hariBuka: string;
  maksHariBooking: number;
  noWhatsapp: string | null;
  alamatPraktik: string | null;
}

export const DEFAULT_CLINIC_SETTING: ClinicSettingData = {
  id: 1,
  kuotaHarian: 10,
  hariBuka: "1,2,3,4,5,6",
  maksHariBooking: 14,
  noWhatsapp: null,
  alamatPraktik: null,
};

let turnSettingPromise: Promise<ClinicSettingData> | null = null;

const fetchClinicSettingCached = cache(async (): Promise<ClinicSettingData> => {
  if (turnSettingPromise) {
    return turnSettingPromise;
  }

  turnSettingPromise = (async () => {
    const setting = prisma.clinicSetting?.findFirst
      ? await prisma.clinicSetting.findFirst({
          where: { id: 1 },
        })
      : null;
    if (!setting) {
      return DEFAULT_CLINIC_SETTING;
    }
    return {
      id: setting.id,
      kuotaHarian: setting.kuotaHarian,
      hariBuka: setting.hariBuka,
      maksHariBooking: setting.maksHariBooking,
      noWhatsapp: setting.noWhatsapp ?? null,
      alamatPraktik: setting.alamatPraktik ?? null,
    };
  })().finally(() => {
    turnSettingPromise = null;
  });

  return turnSettingPromise;
});

/**
 * Mengambil pengaturan klinik dari database atau mengembalikan default jika belum ada.
 * Dibungkus React cache() agar tidak ada kueri berulang dalam satu permintaan.
 */
export async function getClinicSetting(): Promise<ClinicSettingData> {
  return await fetchClinicSettingCached();
}

export interface ClinicClosureItem {
  id: string;
  tanggal: Date;
  alasan: string | null;
  createdAt: Date;
}

export interface PaginatedClosures {
  items: ClinicClosureItem[];
  total: number;
  page: number;
  totalPages: number;
}

/**
 * Mengambil daftar tanggal tutup klinik dengan paginasi, terdekat dulu.
 */
export async function getClinicClosures(options?: {
  page?: number;
  limit?: number;
}): Promise<PaginatedClosures> {
  const page = Math.max(1, options?.page || 1);
  const limit = Math.max(1, options?.limit || 5);
  const skip = (page - 1) * limit;

  if (!prisma.clinicClosure?.count || !prisma.clinicClosure?.findMany) {
    return { items: [], total: 0, page: 1, totalPages: 1 };
  }

  const todayStr = getTodayJakartaYmd();
  const dToday = parsePureUtcDate(todayStr);

  const [total, items] = await Promise.all([
    prisma.clinicClosure.count({
      where: {
        tanggal: {
          gte: dToday,
        },
      },
    }),
    prisma.clinicClosure.findMany({
      where: {
        tanggal: {
          gte: dToday,
        },
      },
      orderBy: {
        tanggal: "asc",
      },
      skip,
      take: limit,
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return {
    items,
    total,
    page,
    totalPages,
  };
}

/**
 * Menghitung berapa tanggal mendatang yang memiliki jumlah janji aktif melebihi kuota baru.
 */
export async function cekJanjiTerdampakKuota(kuotaBaru: number): Promise<number> {
  const todayStr = getTodayJakartaYmd();
  const dToday = parsePureUtcDate(todayStr);

  // Ambil tanggal-tanggal aktif mendatang
  const appointments = await prisma.appointment.groupBy({
    by: ["tanggal"],
    where: {
      tanggal: {
        gt: dToday,
      },
      status: {
        in: ["MENUNGGU", "DIKONFIRMASI"],
      },
    },
    _count: {
      id: true,
    },
    having: {
      id: {
        _count: {
          gt: kuotaBaru,
        },
      },
    },
  });

  return appointments.length;
}

/**
 * Menghitung jumlah janji aktif pada satu tanggal tertentu.
 */
export async function cekJanjiPadaTanggal(tanggalStr: string): Promise<number> {
  const dTanggal = parsePureUtcDate(tanggalStr);
  const count = await prisma.appointment.count({
    where: {
      tanggal: dTanggal,
      status: {
        in: ["MENUNGGU", "DIKONFIRMASI"],
      },
    },
  });
  return count;
}
