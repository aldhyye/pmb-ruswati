import { prisma } from "@/lib/prisma";
import { parsePureUtcDate, formatUtcToYmd, getTodayJakartaYmd } from "@/lib/pregnancy";
import { BATAS_DAFTAR_TUNGGU, bisaBooking } from "@/lib/booking/aturan";
import { getClinicSetting, type ClinicSettingData } from "@/lib/queries/pengaturan";
import type { KetersediaanTanggalResult } from "@/lib/booking/types";

/**
 * Memeriksa ketersediaan kuota kursi pasti, daftar tunggu, dan status operasional
 * untuk beberapa tanggal sekaligus dengan satu kueri agregat.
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
      by: ["tanggal", "status"],
      where: {
        tanggal: { in: dateObjs },
        status: { in: ["MENUNGGU", "DIKONFIRMASI", "SELESAI"] },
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

  const terkonfirmasiMap = new Map<string, number>();
  const menungguMap = new Map<string, number>();

  counts.forEach((c) => {
    const ymd = formatUtcToYmd(new Date(c.tanggal));
    const jml = c._count.id;
    if (c.status === "DIKONFIRMASI" || c.status === "SELESAI") {
      terkonfirmasiMap.set(ymd, (terkonfirmasiMap.get(ymd) || 0) + jml);
    } else if (c.status === "MENUNGGU") {
      menungguMap.set(ymd, (menungguMap.get(ymd) || 0) + jml);
    }
  });

  return daftarTanggal.map((tglStr) => {
    const dTarget = parsePureUtcDate(tglStr);
    const ymd = formatUtcToYmd(dTarget);
    const terkonfirmasi = terkonfirmasiMap.get(ymd) || 0;
    const menunggu = menungguMap.get(ymd) || 0;
    const totalMasuk = terkonfirmasi + menunggu;
    const isTutup = closureMap.has(ymd);

    const cek = bisaBooking({
      tanggal: dTarget,
      hariIni: todayJakarta,
      hariBuka: setting.hariBuka,
      maksHari: setting.maksHariBooking,
      tutup: isTutup,
      terkonfirmasi,
      menunggu,
      kuota: setting.kuotaHarian,
    });

    const sisa = Math.max(0, setting.kuotaHarian - totalMasuk);
    const sisaDaftarTunggu = cek.ok
      ? Math.max(0, setting.kuotaHarian + BATAS_DAFTAR_TUNGGU - totalMasuk)
      : 0;

    return {
      tanggal: ymd,
      buka: cek.ok,
      daftarTunggu: cek.ok ? cek.daftarTunggu : false,
      sisa,
      sisaDaftarTunggu,
      kuota: setting.kuotaHarian,
      terkonfirmasi,
      menunggu,
      alasanTutup: cek.ok ? undefined : cek.pesan,
    };
  });
}
