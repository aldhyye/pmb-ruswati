import { prisma } from "@/lib/prisma";
import { parsePureUtcDate, formatUtcToYmd, getTodayJakartaYmd } from "@/lib/pregnancy";
import { bisaBooking } from "@/lib/booking/aturan";
import { getClinicSetting, type ClinicSettingData } from "@/lib/queries/pengaturan";
import type { KetersediaanTanggalResult } from "@/lib/booking/types";

/**
 * Memeriksa ketersediaan kuota dan status operasional untuk beberapa tanggal sekaligus
 * dengan satu kueri agregat.
 */
export async function ketersediaanTanggal(
  daftarTanggal: string[],
  settingInput?: ClinicSettingData,
): Promise<KetersediaanTanggalResult[]> {
  if (daftarTanggal.length === 0) return [];

  const setting = settingInput ?? (await getClinicSetting());
  const dateObjs = daftarTanggal.map((t) => parsePureUtcDate(t));
  const todayJakarta = getTodayJakartaYmd();

  const [closures, counts] = await Promise.all([
    prisma.clinicClosure.findMany({
      where: {
        tanggal: { in: dateObjs },
      },
      select: {
        tanggal: true,
        alasan: true,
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
