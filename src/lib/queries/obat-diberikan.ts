import type { Prisma } from "@/generated/prisma/client";
import type { PrescribedMedicineItem } from "@/lib/validation/obat-diberikan";
import { hitungStokTersedia } from "@/lib/stok";
import { keluarkanStok } from "@/lib/queries/stok";

export interface SimpanObatItemResult {
  recordMedicineId: string;
  medicineId: string | null;
  namaObat: string;
  jumlah: string;
  satuan?: string;
  jumlahKeluar: number | null;
  sisaStok?: number;
  isFromStock: boolean;
}

export interface SimpanObatDiberikanResult {
  items: SimpanObatItemResult[];
  affectedMedicineIds: string[];
}

/**
 * Satu jalur penyimpanan obat yang diberikan pada rekam medis kunjungan (ANC dan Umum).
 * Memisahkan baris stok inventaris dan obat lain, memvalidasi ketersediaan stok,
 * mencatat RecordMedicine, dan memanggil keluarkanStok (FEFO) secara atomik.
 */
export async function simpanObatDiberikan(
  tx: Prisma.TransactionClient,
  recordId: string,
  baris: PrescribedMedicineItem[],
): Promise<SimpanObatDiberikanResult> {
  const items: SimpanObatItemResult[] = [];
  const affectedMedicineIds: string[] = [];

  for (const m of baris) {
    if (!m.namaObat || !m.namaObat.trim()) {
      continue;
    }

    const isFromStock = Boolean(m.medicineId && m.medicineId.trim());

    if (isFromStock && m.medicineId) {
      const med = await tx.medicine.findUnique({
        where: { id: m.medicineId.trim() },
        include: {
          batches: {
            where: { jumlahSisa: { gt: 0 } },
            select: { id: true, kedaluwarsa: true, jumlahSisa: true },
          },
        },
      });

      if (!med || !med.aktif) {
        throw new Error(
          `Obat "${m.namaObat}" tidak ditemukan atau sudah tidak aktif.`,
        );
      }

      const stokTersedia = hitungStokTersedia(med.batches);
      const jumlahKeluar = m.jumlahKeluar ? Number(m.jumlahKeluar) : 1;

      if (jumlahKeluar > stokTersedia) {
        throw new Error(
          `Stok obat "${med.nama}" tidak mencukupi. Tersedia: ${stokTersedia} ${med.satuan}, diminta: ${jumlahKeluar} ${med.satuan}.`,
        );
      }

      const namaObat = med.nama;
      const jumlahText = `${jumlahKeluar} ${med.satuan}`;

      const recMed = await tx.recordMedicine.create({
        data: {
          recordId,
          medicineId: med.id,
          jumlahKeluar,
          namaObat,
          jumlah: jumlahText,
          aturanPakai: m.aturanPakai?.trim() || null,
        },
        select: { id: true },
      });

      // Pengeluaran stok FEFO atomik
      await keluarkanStok(tx, med.id, jumlahKeluar, recMed.id);

      affectedMedicineIds.push(med.id);
      items.push({
        recordMedicineId: recMed.id,
        medicineId: med.id,
        namaObat,
        jumlah: jumlahText,
        satuan: med.satuan,
        jumlahKeluar,
        sisaStok: stokTersedia - jumlahKeluar,
        isFromStock: true,
      });
    } else {
      // Obat lain (tidak mengurangi stok)
      const namaObat = m.namaObat.trim();
      let jumlahText = m.jumlah?.trim() || null;
      if (m.satuan?.trim()) {
        const sat = m.satuan.trim();
        if (jumlahText && !jumlahText.endsWith(sat)) {
          jumlahText = `${jumlahText} ${sat}`.trim();
        } else if (!jumlahText) {
          jumlahText = sat;
        }
      }

      const recMed = await tx.recordMedicine.create({
        data: {
          recordId,
          medicineId: null,
          jumlahKeluar: null,
          namaObat,
          jumlah: jumlahText,
          aturanPakai: m.aturanPakai?.trim() || null,
        },
        select: { id: true },
      });

      items.push({
        recordMedicineId: recMed.id,
        medicineId: null,
        namaObat,
        jumlah: jumlahText || "-",
        satuan: m.satuan?.trim(),
        jumlahKeluar: null,
        isFromStock: false,
      });
    }
  }

  return { items, affectedMedicineIds };
}
