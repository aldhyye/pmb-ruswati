import type { Prisma } from "@/generated/prisma/client";
import { keluarkanStok } from "@/lib/queries/stok";
import { hitungStokTersedia } from "@/lib/stok";
import { hitungPenguranganStok } from "@/lib/obat/pengurangan-stok";
import type { SimpanObatInputItem } from "./obat-diberikan";

export interface KoreksiStokResult {
  hasStockChange: boolean;
  affectedMedicineIds: string[];
}

/**
 * Mengembalikan stok ke batch asal dengan metode LIFO (alokasi terakhir dikembalikan dulu).
 */
async function kembalikanStokLifo(
  tx: Prisma.TransactionClient,
  medId: string,
  recordMedicineId: string | null,
  recordId: string,
  movements: Array<{ batchId: string | null; jumlah: number }>,
  jumlahHarusKembali: number,
  catatanAksi: string,
) {
  let sisa = jumlahHarusKembali;
  for (const mov of movements) {
    if (sisa <= 0) break;
    if (!mov.batchId) continue;

    const kembalikan = Math.min(sisa, mov.jumlah);
    if (kembalikan <= 0) continue;

    await tx.stockBatch.update({
      where: { id: mov.batchId },
      data: { jumlahSisa: { increment: kembalikan } },
    });
    await tx.medicine.update({
      where: { id: medId },
      data: { stok: { increment: kembalikan } },
    });
    await tx.stockMovement.create({
      data: {
        medicineId: medId,
        batchId: mov.batchId,
        recordMedicineId,
        tipe: "MASUK",
        alasan: "KOREKSI",
        jumlah: kembalikan,
        catatan: `${catatanAksi} (${recordId})`,
      },
    });
    sisa -= kembalikan;
  }
}

/**
 * Mengoreksi stok obat pada rekam medis kunjungan:
 * 1. Menghitung delta = jumlahBaru - jumlahLama.
 * 2. delta < 0: kembalikan |delta| ke batch asal via LIFO (MASUK KOREKSI).
 * 3. delta > 0: kurangi delta via FEFO (keluarkanStok). Cek stok cukup hanya terhadap delta.
 * 4. delta == 0: tidak ada mutasi stok.
 * 5. Baris dihapus: kembalikan seluruh jumlahLama ke batch asal.
 * 6. Baris baru: kurangi jumlahBaru via FEFO.
 */
export async function koreksiStokKunjungan(
  tx: Prisma.TransactionClient,
  recordId: string,
  obatBaruList: SimpanObatInputItem[],
): Promise<KoreksiStokResult> {
  const affectedMedicineIds = new Set<string>();
  let hasStockChange = false;

  // 1. Ambil obat lama beserta pergerakan stok KELUAR (urut LIFO: terbaru dulu)
  const oldMedicines = await tx.recordMedicine.findMany({
    where: { recordId },
    include: {
      movements: {
        where: { tipe: "KELUAR" },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      },
    },
  });

  const validBaru = obatBaruList.filter((b) => Boolean(b.namaObat?.trim()));
  const matchedOldIds = new Set<string>();

  for (const baru of validBaru) {
    const medId = baru.medicineId?.trim() || null;
    const isFromStock = Boolean(medId);

    // Cari entri lama yang cocok
    let matchedOld = baru.recordMedicineId
      ? oldMedicines.find(
          (old) =>
            !matchedOldIds.has(old.id) &&
            old.id === baru.recordMedicineId &&
            ((medId && old.medicineId === medId) || (!medId && !old.medicineId)),
        )
      : undefined;

    if (!matchedOld) {
      matchedOld = oldMedicines.find((old) => {
        if (matchedOldIds.has(old.id)) return false;
        if (medId && old.medicineId === medId) return true;
        if (!medId && !old.medicineId && old.namaObat.toLowerCase() === baru.namaObat.trim().toLowerCase()) {
          return true;
        }
        return false;
      });
    }

    if (matchedOld) {
      matchedOldIds.add(matchedOld.id);
    }

    if (isFromStock && medId) {
      const med = await tx.medicine.findUnique({
        where: { id: medId },
        include: {
          batches: {
            where: { jumlahSisa: { gt: 0 } },
            select: { id: true, kedaluwarsa: true, jumlahSisa: true },
          },
        },
      });

      if (!med || !med.aktif) {
        throw new Error(`Obat "${baru.namaObat}" tidak ditemukan atau sudah tidak aktif.`);
      }

      const stokTersedia = hitungStokTersedia(med.batches);
      const jumlahKeluarLama = matchedOld ? (matchedOld.jumlahKeluar ?? 0) : 0;
      const stokTersediaEfektif = stokTersedia + jumlahKeluarLama;

      const inputJumlah = baru.jumlah
        ? String(baru.jumlah)
        : baru.jumlahKeluar !== undefined && baru.jumlahKeluar !== null
          ? String(baru.jumlahKeluar)
          : "1";
      const inputSatuan = baru.satuan?.trim() || med.satuan;

      const pengurangan = hitungPenguranganStok({
        isCustom: false,
        satuanStok: med.satuan,
        stokTersedia: stokTersediaEfektif,
        jumlahInput: inputJumlah,
        satuanInput: inputSatuan,
        kurangiStokManual: baru.jumlahKeluar,
      });

      if (pengurangan.galat) {
        throw new Error(`Stok obat "${med.nama}" tidak mencukupi: ${pengurangan.galat}`);
      }

      const jumlahKeluarBaru = pengurangan.jumlahKeluar ?? 0;
      let jumlahTextBaru = baru.jumlah?.trim() || `${jumlahKeluarBaru} ${inputSatuan}`;
      if (inputSatuan && !jumlahTextBaru.endsWith(inputSatuan)) {
        jumlahTextBaru = `${jumlahTextBaru} ${inputSatuan}`.trim();
      }

      if (matchedOld) {
        const delta = jumlahKeluarBaru - jumlahKeluarLama;

        if (delta > 0) {
          if (delta > stokTersedia) {
            throw new Error(
              `Stok obat "${med.nama}" tidak mencukupi untuk penambahan ${delta} ${med.satuan} (tersedia: ${stokTersedia} ${med.satuan}).`,
            );
          }
          hasStockChange = true;
          affectedMedicineIds.add(medId);
          await keluarkanStok(tx, medId, delta, matchedOld.id);
        } else if (delta < 0) {
          hasStockChange = true;
          affectedMedicineIds.add(medId);
          await kembalikanStokLifo(
            tx,
            medId,
            matchedOld.id,
            recordId,
            matchedOld.movements,
            Math.abs(delta),
            "Koreksi pengurangan obat kunjungan",
          );
        }

        await tx.recordMedicine.update({
          where: { id: matchedOld.id },
          data: {
            namaObat: med.nama,
            jumlahKeluar: jumlahKeluarBaru,
            jumlah: jumlahTextBaru,
            aturanPakai: baru.aturanPakai?.trim() || null,
          },
        });
      } else {
        if (jumlahKeluarBaru > stokTersedia) {
          throw new Error(
            `Stok obat "${med.nama}" tidak mencukupi. Tersedia: ${stokTersedia} ${med.satuan}, diminta: ${jumlahKeluarBaru} ${med.satuan}.`,
          );
        }
        hasStockChange = true;
        affectedMedicineIds.add(medId);
        const createdRm = await tx.recordMedicine.create({
          data: {
            recordId,
            medicineId: medId,
            namaObat: med.nama,
            jumlah: jumlahTextBaru,
            aturanPakai: baru.aturanPakai?.trim() || null,
            jumlahKeluar: jumlahKeluarBaru,
          },
        });

        if (jumlahKeluarBaru > 0) {
          await keluarkanStok(tx, medId, jumlahKeluarBaru, createdRm.id);
        }
      }
    } else {
      // Obat kustom / non-stok
      const namaObat = baru.namaObat.trim();
      const sat = baru.satuan?.trim() || "";
      let jumlahText = baru.jumlah?.trim() || null;
      if (sat) {
        if (jumlahText && !jumlahText.endsWith(sat)) {
          jumlahText = `${jumlahText} ${sat}`.trim();
        } else if (!jumlahText) {
          jumlahText = sat;
        }
      }

      if (matchedOld) {
        await tx.recordMedicine.update({
          where: { id: matchedOld.id },
          data: {
            namaObat,
            jumlah: jumlahText,
            aturanPakai: baru.aturanPakai?.trim() || null,
            medicineId: null,
            jumlahKeluar: null,
          },
        });
      } else {
        await tx.recordMedicine.create({
          data: {
            recordId,
            medicineId: null,
            namaObat,
            jumlah: jumlahText,
            aturanPakai: baru.aturanPakai?.trim() || null,
            jumlahKeluar: null,
          },
        });
      }
    }
  }

  // 2. Tangani obat lama yang dihapus dari kunjungan
  for (const old of oldMedicines) {
    if (matchedOldIds.has(old.id)) continue;

    if (old.medicineId && old.movements.length > 0) {
      hasStockChange = true;
      affectedMedicineIds.add(old.medicineId);

      const totalKeluar = old.jumlahKeluar ?? old.movements.reduce((sum, m) => sum + m.jumlah, 0);
      await kembalikanStokLifo(
        tx,
        old.medicineId,
        null,
        recordId,
        old.movements,
        totalKeluar,
        "Koreksi penghapusan obat dari kunjungan",
      );

      await tx.stockMovement.updateMany({
        where: { recordMedicineId: old.id },
        data: { recordMedicineId: null },
      });
    }

    await tx.recordMedicine.delete({ where: { id: old.id } });
  }

  return {
    hasStockChange,
    affectedMedicineIds: Array.from(affectedMedicineIds),
  };
}
