import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { parsePureUtcDate, formatUtcToYmd } from "@/lib/pregnancy";
import { batasHariWib } from "@/lib/periode";

export const ALASAN_TIDAK_HADIR_OTOMATIS = "Tidak hadir (ditutup otomatis)";
export const ALASAN_TIDAK_DIPROSES_OTOMATIS =
  "Tidak diproses hingga tanggal lewat (ditutup otomatis)";

/**
 * Mengonversi objek Date (timestamp UTC) ke tanggal kalender YYYY-MM-DD
 * dalam zona waktu Asia/Jakarta (WIB).
 */
export function formatDateToJakartaYmd(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/**
 * Mengonversi tanggal kunjungan (string YYYY-MM-DD, ISO string, atau Date UTC)
 * menjadi Date murni UTC (00:00:00Z) yang cocok dengan kolom Appointment.tanggal (@db.Date)
 * berdasarkan tanggal kalender Asia/Jakarta.
 */
export function normalisasiTanggalKunjunganWib(
  tanggalKunjunganWIB: Date | string,
): Date {
  if (typeof tanggalKunjunganWIB === "string") {
    const trimmed = tanggalKunjunganWIB.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      return parsePureUtcDate(trimmed);
    }
    return parsePureUtcDate(formatDateToJakartaYmd(new Date(trimmed)));
  }
  return parsePureUtcDate(formatDateToJakartaYmd(tanggalKunjunganWIB));
}

export interface AppointmentUpdateManyClient {
  appointment?: {
    updateMany?: Prisma.TransactionClient["appointment"]["updateMany"];
  };
}

/**
 * Menandai janji temu pasien pada tanggal kunjungan (berbasis zona waktu Asia/Jakarta)
 * dari status DIKONFIRMASI atau MENUNGGU menjadi SELESAI di dalam transaksi yang sama.
 */
export async function tandaiJanjiSelesaiOtomatis(
  tx: AppointmentUpdateManyClient,
  patientId: string,
  tanggalKunjunganWIB: Date | string,
): Promise<number> {
  if (!tx.appointment?.updateMany) {
    return 0;
  }

  const dTanggal = normalisasiTanggalKunjunganWib(tanggalKunjunganWIB);
  const res = await tx.appointment.updateMany({
    where: {
      patientId,
      tanggal: dTanggal,
      status: { in: ["DIKONFIRMASI", "MENUNGGU"] },
    },
    data: {
      status: "SELESAI",
    },
  });

  return res.count;
}

export interface TutupJanjiLampauResult {
  selesai: number;
  batalTidakHadir: number;
  batalTidakDiproses: number;
}

/**
 * Fungsi idempotent untuk menutup seluruh janji temu dengan tanggal < hari ini WIB:
 * - DIKONFIRMASI yang memiliki MedicalRecord pasien pada tanggal WIB tersebut -> SELESAI.
 * - DIKONFIRMASI tanpa kunjungan -> BATAL, alasanTolak = "Tidak hadir (ditutup otomatis)".
 * - MENUNGGU -> BATAL, alasanTolak = "Tidak diproses hingga tanggal lewat (ditutup otomatis)".
 *
 * Menggunakan updateMany dan TIDAK memanggil revalidatePath agar aman dipanggil saat render.
 */
export async function tutupJanjiLampau(
  now?: Date,
): Promise<TutupJanjiLampauResult> {
  if (
    !prisma.appointment?.findMany ||
    !prisma.appointment?.updateMany
  ) {
    return { selesai: 0, batalTidakHadir: 0, batalTidakDiproses: 0 };
  }

  const todayYmd = formatDateToJakartaYmd(now ?? new Date());
  const dTodayWib = parsePureUtcDate(todayYmd);

  // 1. Cari janji DIKONFIRMASI yang tanggalnya sudah lampau (< hari ini WIB)
  const pastConfirmed = await prisma.appointment.findMany({
    where: {
      tanggal: { lt: dTodayWib },
      status: "DIKONFIRMASI",
    },
    select: {
      id: true,
      patientId: true,
      tanggal: true,
    },
  });

  let selesai = 0;
  let batalTidakHadir = 0;

  if (Array.isArray(pastConfirmed) && pastConfirmed.length > 0) {
    const patientIds = Array.from(new Set(pastConfirmed.map((a) => a.patientId)));
    const ymdList = pastConfirmed.map((a) => formatUtcToYmd(a.tanggal)).sort();
    const minYmd = ymdList[0];
    const maxYmd = ymdList[ymdList.length - 1];
    const bounds = batasHariWib(minYmd, maxYmd);

    const records = prisma.medicalRecord?.findMany
      ? await prisma.medicalRecord.findMany({
          where: {
            patientId: { in: patientIds },
            tanggal: {
              gte: bounds.gte,
              lt: bounds.lt,
            },
          },
          select: {
            patientId: true,
            tanggal: true,
          },
        })
      : [];

    const visitedKeys = new Set<string>();
    for (const rec of records) {
      const recYmd = formatDateToJakartaYmd(new Date(rec.tanggal));
      visitedKeys.add(`${rec.patientId}|${recYmd}`);
    }

    const selesaiIds: string[] = [];
    const batalTidakHadirIds: string[] = [];

    for (const appt of pastConfirmed) {
      const apptYmd = formatUtcToYmd(appt.tanggal);
      if (visitedKeys.has(`${appt.patientId}|${apptYmd}`)) {
        selesaiIds.push(appt.id);
      } else {
        batalTidakHadirIds.push(appt.id);
      }
    }

    if (selesaiIds.length > 0) {
      const resSelesai = await prisma.appointment.updateMany({
        where: {
          id: { in: selesaiIds },
          status: "DIKONFIRMASI",
        },
        data: {
          status: "SELESAI",
        },
      });
      selesai = resSelesai?.count ?? 0;
    }

    if (batalTidakHadirIds.length > 0) {
      const resBatal = await prisma.appointment.updateMany({
        where: {
          id: { in: batalTidakHadirIds },
          status: "DIKONFIRMASI",
        },
        data: {
          status: "BATAL",
          alasanTolak: ALASAN_TIDAK_HADIR_OTOMATIS,
        },
      });
      batalTidakHadir = resBatal?.count ?? 0;
    }
  }

  // 2. Tutup seluruh janji MENUNGGU yang tanggalnya sudah lewat (< hari ini WIB)
  const resMenunggu = await prisma.appointment.updateMany({
    where: {
      tanggal: { lt: dTodayWib },
      status: "MENUNGGU",
    },
    data: {
      status: "BATAL",
      alasanTolak: ALASAN_TIDAK_DIPROSES_OTOMATIS,
    },
  });

  return {
    selesai,
    batalTidakHadir,
    batalTidakDiproses: resMenunggu?.count ?? 0,
  };
}
