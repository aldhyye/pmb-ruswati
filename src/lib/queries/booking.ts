import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import {
  parsePureUtcDate,
  formatUtcToYmd,
  getTodayJakartaYmd,
} from "@/lib/pregnancy";
import {
  bisaBooking,
  transisiStatus,
  type StatusBooking,
  type PeranUser,
} from "@/lib/booking/aturan";
import { getClinicSetting } from "@/lib/queries/pengaturan";
import type {
  BookingInput,
  KetersediaanTanggalResult,
} from "@/lib/booking/types";

export type { BookingInput, KetersediaanTanggalResult };

/**
 * Membuat janji temu baru dalam satu transaksi database dengan pg_advisory_xact_lock.
 */
export async function buatBooking(
  patientId: string,
  tanggal: string | Date,
  keluhan?: string | null,
) {
  const dTanggal = parsePureUtcDate(tanggal);
  const ymd = formatUtcToYmd(dTanggal);
  const dateInt = parseInt(ymd.replace(/-/g, ""), 10);

  if (keluhan && keluhan.trim().length > 200) {
    throw new Error("Keluhan maksimal 200 karakter.");
  }

  return await prisma.$transaction(async (tx) => {
    // 1. Kunci advisory terparameter untuk mencegah race condition kuota pada tanggal yang sama
    await tx.$executeRaw(Prisma.sql`SELECT pg_advisory_xact_lock(${dateInt});`);

    // 2. Ambil pengaturan klinik dan cek tanggal tutup
    const setting = (await tx.clinicSetting.findFirst({ where: { id: 1 } })) || {
      kuotaHarian: 10,
      hariBuka: "1,2,3,4,5,6",
      maksHariBooking: 14,
    };
    const closure = tx.clinicClosure?.findUnique
      ? await tx.clinicClosure.findUnique({
          where: { tanggal: dTanggal },
        })
      : null;

    // 3. Hitung jumlah janji temu aktif pada tanggal tersebut
    const terisi = await tx.appointment.count({
      where: {
        tanggal: dTanggal,
        status: { in: ["MENUNGGU", "DIKONFIRMASI"] },
      },
    });

    // 4. Validasi aturan booking
    const todayJakarta = getTodayJakartaYmd();
    const cekBisa = bisaBooking({
      tanggal: dTanggal,
      hariIni: todayJakarta,
      hariBuka: setting.hariBuka,
      maksHari: setting.maksHariBooking,
      tutup: Boolean(closure),
      terisi,
      kuota: setting.kuotaHarian,
    });

    if (!cekBisa.ok) {
      throw new Error(cekBisa.pesan);
    }

    // 5. Batasi satu janji aktif per pasien per tanggal
    const existingOnDate = await tx.appointment.findFirst({
      where: {
        patientId,
        tanggal: dTanggal,
        status: { in: ["MENUNGGU", "DIKONFIRMASI"] },
      },
    });

    if (existingOnDate) {
      throw new Error("Pasien sudah memiliki janji temu aktif pada tanggal ini.");
    }

    // 6. Batasi maksimal 3 janji aktif mendatang per pasien
    const dToday = parsePureUtcDate(todayJakarta);
    const activeCount = await tx.appointment.count({
      where: {
        patientId,
        tanggal: { gte: dToday },
        status: { in: ["MENUNGGU", "DIKONFIRMASI"] },
      },
    });

    if (activeCount >= 3) {
      throw new Error(
        "Pasien sudah memiliki batas maksimal 3 janji temu aktif mendatang.",
      );
    }

    // 7. Buat Appointment berstatus MENUNGGU
    return await tx.appointment.create({
      data: {
        patientId,
        tanggal: dTanggal,
        keluhan: keluhan?.trim() || null,
        status: "MENUNGGU",
      },
      include: {
        patient: {
          select: {
            id: true,
            nama: true,
            rmSeq: true,
          },
        },
      },
    });
  });
}

/**
 * Mengubah status janji temu sesuai peran dan aturan transisi status.
 */
export async function ubahStatusBooking(
  id: string,
  ke: StatusBooking,
  peran: PeranUser,
  alasan?: string | null,
) {
  const appt = await prisma.appointment.findUnique({
    where: { id },
  });

  if (!appt) {
    throw new Error("Janji temu tidak ditemukan.");
  }

  const cekTransisi = transisiStatus(appt.status as StatusBooking, ke, peran, {
    tanggal: appt.tanggal,
    hariIni: getTodayJakartaYmd(),
  });

  if (!cekTransisi.ok) {
    throw new Error(cekTransisi.pesan);
  }

  const needsAlasan = ke === "DITOLAK" || (ke === "BATAL" && peran === "BIDAN");
  if (needsAlasan) {
    const trimmed = alasan?.trim() || "";
    if (trimmed.length < 3 || trimmed.length > 200) {
      throw new Error(
        "Alasan wajib diisi (minimal 3 karakter, maksimal 200 karakter).",
      );
    }
  }

  return await prisma.appointment.update({
    where: { id },
    data: {
      status: ke,
      alasanTolak: alasan?.trim() || null,
    },
    include: {
      patient: {
        select: {
          id: true,
          nama: true,
          rmSeq: true,
        },
      },
    },
  });
}

/**
 * Memeriksa ketersediaan kuota dan status operasional untuk beberapa tanggal sekaligus
 * dengan satu kueri agregat.
 */
export async function ketersediaanTanggal(
  daftarTanggal: string[],
): Promise<KetersediaanTanggalResult[]> {
  if (daftarTanggal.length === 0) return [];

  const setting = await getClinicSetting();
  const dateObjs = daftarTanggal.map((t) => parsePureUtcDate(t));
  const todayJakarta = getTodayJakartaYmd();

  const [closures, counts] = await Promise.all([
    prisma.clinicClosure.findMany({
      where: {
        tanggal: { in: dateObjs },
      },
    }),
    prisma.appointment.groupBy({
      by: ["tanggal"],
      where: {
        tanggal: { in: dateObjs },
        status: { in: ["MENUNGGU", "DIKONFIRMASI"] },
      },
      _count: {
        id: true,
      },
    }),
  ]);

  const closureMap = new Map<string, string | null>();
  closures.forEach((c) => {
    closureMap.set(formatUtcToYmd(new Date(c.tanggal)), c.alasan);
  });

  const countMap = new Map<string, number>();
  counts.forEach((c) => {
    countMap.set(formatUtcToYmd(new Date(c.tanggal)), c._count.id);
  });

  return daftarTanggal.map((tglStr) => {
    const dTarget = parsePureUtcDate(tglStr);
    const ymd = formatUtcToYmd(dTarget);
    const terisi = countMap.get(ymd) || 0;
    const isTutup = closureMap.has(ymd);
    const sisa = Math.max(0, setting.kuotaHarian - terisi);

    const cek = bisaBooking({
      tanggal: dTarget,
      hariIni: todayJakarta,
      hariBuka: setting.hariBuka,
      maksHari: setting.maksHariBooking,
      tutup: isTutup,
      terisi,
      kuota: setting.kuotaHarian,
    });

    return {
      tanggal: ymd,
      buka: cek.ok,
      sisa,
      kuota: setting.kuotaHarian,
      terisi,
      alasanTutup: cek.ok ? undefined : cek.pesan,
    };
  });
}
