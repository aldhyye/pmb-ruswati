import type { Prisma } from "@/generated/prisma/client";
import type { PrescribedMedicineItem } from "@/lib/validation/obat-diberikan";
import { hitungStokTersedia } from "@/lib/stok";
import { keluarkanStok } from "@/lib/queries/stok";
import { hitungPenguranganStok } from "@/lib/obat/pengurangan-stok";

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

export interface SimpanObatInputItem {
  medicineId?: string | null;
  namaObat: string;
  jumlah?: string | null;
  satuan?: string | null;
  aturanPakai?: string | null;
  jumlahKeluar?: number | null;
  satuanStok?: string | null;
  stokTersedia?: number | null;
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
  baris: SimpanObatInputItem[],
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
      const inputJumlah = m.jumlah
        ? String(m.jumlah)
        : (m.jumlahKeluar !== undefined && m.jumlahKeluar !== null ? String(m.jumlahKeluar) : "1");
      const inputSatuan = m.satuan?.trim() || med.satuan;

      const pengurangan = hitungPenguranganStok({
        isCustom: false,
        satuanStok: med.satuan,
        stokTersedia,
        jumlahInput: inputJumlah,
        satuanInput: inputSatuan,
        kurangiStokManual: m.jumlahKeluar,
      });

      const jumlahKeluar = pengurangan.jumlahKeluar ?? (m.jumlahKeluar !== undefined && m.jumlahKeluar !== null ? Number(m.jumlahKeluar) : 0);

      if (jumlahKeluar > stokTersedia) {
        throw new Error(
          `Stok obat "${med.nama}" tidak mencukupi. Tersedia: ${stokTersedia} ${med.satuan}, diminta: ${jumlahKeluar} ${med.satuan}.`,
        );
      }

      if (pengurangan.galat) {
        throw new Error(pengurangan.galat);
      }

      const namaObat = med.nama;
      const satuan = inputSatuan;
      let jumlahText = m.jumlah?.trim() || `${jumlahKeluar} ${satuan}`;
      if (satuan && !jumlahText.endsWith(satuan)) {
        jumlahText = `${jumlahText} ${satuan}`.trim();
      }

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

      // Pengeluaran stok FEFO atomik hanya bila jumlahKeluar > 0
      if (jumlahKeluar > 0) {
        await keluarkanStok(tx, med.id, jumlahKeluar, recMed.id);
        affectedMedicineIds.push(med.id);
      }

      items.push({
        recordMedicineId: recMed.id,
        medicineId: med.id,
        namaObat,
        jumlah: jumlahText,
        satuan,
        jumlahKeluar,
        sisaStok: stokTersedia - jumlahKeluar,
        isFromStock: true,
      });
    } else {
      // Obat lain (tidak mengurangi stok)
      const namaObat = m.namaObat.trim();
      const sat = m.satuan?.trim() || "";
      let jumlahText = m.jumlah?.trim() || null;
      if (sat) {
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
        satuan: sat,
        jumlahKeluar: null,
        isFromStock: false,
      });
    }
  }

  return { items, affectedMedicineIds };
}
