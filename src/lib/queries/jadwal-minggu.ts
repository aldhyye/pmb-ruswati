import { prisma } from "@/lib/prisma";
import {
  parsePureUtcDate,
  formatUtcToYmd,
  getTodayJakartaYmd,
} from "@/lib/pregnancy";
import { getClinicSetting } from "@/lib/queries/pengaturan";
import { parseHariBukaSet } from "@/lib/booking/aturan";
import {
  hitungBatasMinggu,
  formatDayItem,
  type DaySummaryItem,
  type BatasMingguResult,
} from "@/lib/jadwal-minggu";

export interface RingkasanMingguResult extends BatasMingguResult {
  hariItems: DaySummaryItem[];
}

/**
 * Mengambil ringkasan data 7 hari dalam minggu tertentu (Senin s/d Minggu)
 * untuk ditampilkan pada strip minggu jadwal bidan.
 */
export async function getRingkasanMingguJadwal(
  selectedTanggal: string,
): Promise<RingkasanMingguResult> {
  const batas = hitungBatasMinggu(selectedTanggal);
  const todayYmd = getTodayJakartaYmd();
  const setting = await getClinicSetting();
  const hariBukaSet = parseHariBukaSet(setting.hariBuka);

  const datesAsUtc = batas.daftarHari.map((d) => parsePureUtcDate(d));

  // Ambil appointments & closures untuk 7 hari dalam 2 query paralel
  const [closures, appointments] = await Promise.all([
    prisma.clinicClosure.findMany({
      where: {
        tanggal: { in: datesAsUtc },
      },
    }),
    prisma.appointment.findMany({
      where: {
        tanggal: { in: datesAsUtc },
      },
      select: {
        tanggal: true,
        status: true,
      },
    }),
  ]);

  const closureMap = new Map<string, string | null>();
  for (const c of closures) {
    closureMap.set(formatUtcToYmd(c.tanggal), c.alasan || "");
  }

  // Hitung appointment per tanggal
  const countMap = new Map<
    string,
    { terisi: number; total: number; menunggu: number }
  >();
  for (const a of appointments) {
    const ymd = formatUtcToYmd(a.tanggal);
    const existing = countMap.get(ymd) || { terisi: 0, total: 0, menunggu: 0 };
    existing.total += 1;
    if (a.status === "MENUNGGU" || a.status === "DIKONFIRMASI") {
      existing.terisi += 1;
    }
    if (a.status === "MENUNGGU") {
      existing.menunggu += 1;
    }
    countMap.set(ymd, existing);
  }

  const hariItems: DaySummaryItem[] = batas.daftarHari.map((ymd, idx) => {
    const basic = formatDayItem(ymd, idx, todayYmd, selectedTanggal);
    const dUtc = parsePureUtcDate(ymd);
    const rawDay = dUtc.getUTCDay();
    const isoDay = rawDay === 0 ? 7 : rawDay;
    const isLiburMingguan = !hariBukaSet.has(isoDay);
    const isTutup = closureMap.has(ymd);
    const alasanTutup = isTutup ? closureMap.get(ymd) : null;

    const counts = countMap.get(ymd) || { terisi: 0, total: 0, menunggu: 0 };

    return {
      ...basic,
      terisi: counts.terisi,
      kuotaHarian: setting.kuotaHarian,
      isTutup,
      alasanTutup,
      isLiburMingguan,
      totalJanji: counts.total,
      menunggu: counts.menunggu,
    };
  });

  return {
    ...batas,
    hariItems,
  };
}

/**
 * Mencari tanggal janji terdekat bila hari yang dipilih tidak memiliki janji temu.
 */
export async function getHariTerdekatAdaJanji(
  selectedTanggal: string,
): Promise<{ tanggal: string; label: string } | null> {
  const dSelected = parsePureUtcDate(selectedTanggal);

  // 1. Cari tanggal ke depan (paling dekat)
  let nearest = await prisma.appointment.findFirst({
    where: {
      tanggal: { gt: dSelected },
    },
    orderBy: {
      tanggal: "asc",
    },
    select: {
      tanggal: true,
    },
  });

  // 2. Jika tidak ada ke depan, cari tanggal ke belakang (paling dekat)
  if (!nearest) {
    nearest = await prisma.appointment.findFirst({
      where: {
        tanggal: { lt: dSelected },
      },
      orderBy: {
        tanggal: "desc",
      },
      select: {
        tanggal: true,
      },
    });
  }

  if (!nearest) return null;

  const ymd = formatUtcToYmd(nearest.tanggal);
  const { formatTanggalLengkapWib } = await import("@/lib/waktu-wib");
  return {
    tanggal: ymd,
    label: formatTanggalLengkapWib(nearest.tanggal),
  };
}
