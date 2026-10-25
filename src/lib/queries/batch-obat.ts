import { prisma } from "@/lib/prisma";
import { hitungPaginasi, parseHalaman, parseUkuran, UKURAN_HALAMAN_BARIS } from "@/lib/paginasi";

/**
 * Mengambil daftar batch obat dengan paginasi dan filter sisa stok.
 */
export async function getBatchesObatPaginated(params: {
  medicineId: string;
  habis?: boolean;
  halaman?: string | number | null;
  ukuran?: string | number | null;
}) {
  const halaman = parseHalaman(params.halaman);
  const ukuran = parseUkuran(params.ukuran, UKURAN_HALAMAN_BARIS);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const where: any = { medicineId: params.medicineId };
  if (!params.habis) {
    where.jumlahSisa = { gt: 0 };
  }

  const [total, batches] = await Promise.all([
    prisma.stockBatch.count({ where }),
    prisma.stockBatch.findMany({
      where,
      skip: (halaman - 1) * ukuran,
      take: ukuran,
      orderBy: [{ kedaluwarsa: "asc" }, { createdAt: "asc" }],
      select: {
        id: true,
        kedaluwarsa: true,
        jumlahAwal: true,
        jumlahSisa: true,
        createdAt: true,
      },
    }),
  ]);

  const paginasi = hitungPaginasi({ total, halaman, ukuran });

  return {
    batches,
    total,
    paginasi,
  };
}
