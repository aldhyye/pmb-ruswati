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
