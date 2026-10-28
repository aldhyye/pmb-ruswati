import { prisma } from "@/lib/prisma";
import {
  parsePureUtcDate,
  formatUtcToYmd,
} from "@/lib/pregnancy";

/**
 * Mencari tanggal janji terdekat bila hari yang dipilih tidak memiliki janji temu.
 */
export async function getHariTerdekatAdaJanji(
  selectedTanggal: string,
): Promise<{ tanggal: string; label: string } | null> {
  const dSelected = parsePureUtcDate(selectedTanggal);

  // Cari tanggal terdekat ke depan dan ke belakang secara paralel
  const [nearestNext, nearestPrev] = await Promise.all([
    prisma.appointment.findFirst({
      where: {
        tanggal: { gt: dSelected },
      },
      orderBy: {
        tanggal: "asc",
      },
      select: {
        tanggal: true,
      },
    }),
    prisma.appointment.findFirst({
      where: {
        tanggal: { lt: dSelected },
      },
      orderBy: {
        tanggal: "desc",
      },
      select: {
        tanggal: true,
      },
    }),
  ]);

  const nearest = nearestNext ?? nearestPrev;

  if (!nearest) return null;

  const ymd = formatUtcToYmd(nearest.tanggal);
  const { formatTanggalLengkapWib } = await import("@/lib/waktu-wib");
  return {
    tanggal: ymd,
    label: formatTanggalLengkapWib(nearest.tanggal),
  };
}
