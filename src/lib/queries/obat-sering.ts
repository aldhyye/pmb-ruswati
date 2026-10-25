import { prisma } from "@/lib/prisma";

export interface RecordMedicineSeringItem {
  medicineId: string | null;
  medicine?: {
    aktif: boolean;
  } | null;
}

/**
 * Logika murni untuk menghitung obat yang sering dipakai:
 * - Mengurutkan menurut frekuensi (jumlah pemakaian terbanyak).
 * - Mengabaikan baris obat lain (tanpa medicineId).
 * - Mengabaikan obat yang sudah nonaktif.
 */
export function hitungObatSeringDipakai(
  records: RecordMedicineSeringItem[],
  limit = 5,
): string[] {
  const frekuensi = new Map<string, number>();

  for (const r of records) {
    if (!r.medicineId) continue;
    if (r.medicine && r.medicine.aktif === false) continue;

    frekuensi.set(r.medicineId, (frekuensi.get(r.medicineId) || 0) + 1);
  }

  return Array.from(frekuensi.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([id]) => id);
}

/**
 * Mengambil maksimal 5 ID obat yang paling sering diberikan dalam 30 hari terakhir.
 */
export async function getFrequentMedicineIds(limit = 5): Promise<string[]> {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const raw = await prisma.recordMedicine.findMany({
    where: {
      medicineId: { not: null },
      record: {
        tanggal: { gte: thirtyDaysAgo },
      },
    },
    select: {
      medicineId: true,
      medicine: {
        select: {
          aktif: true,
        },
      },
    },
  });

  return hitungObatSeringDipakai(raw, limit);
}
