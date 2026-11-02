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
 * Mengoreksi stok obat pada rekam medis kunjungan:
 * 1. Menghitung selisih obat lama vs obat baru.
 * 2. Jika obat dikurangi, kembalikan ke batch asal (LIFO dari mutasi KELUAR lama).
 * 3. Jika obat ditambah, kurangi via FEFO (keluarkanStok).
 * 4. Jika obat dihapus, kembalikan semua mutasi KELUAR ke batch masing-masing.
 * 5. Membuat mutasi baru (tipe MASUK, alasan KOREKSI), tanpa menghapus mutasi lama.
 */
export async function koreksiStokKunjungan(
  tx: Prisma.TransactionClient,
  recordId: string,
  obatBaruList: SimpanObatInputItem[],
): Promise<KoreksiStokResult> {
  const affectedMedicineIds = new Set<string>();
  let hasStockChange = false;

  // 1. Ambil obat lama beserta pergerakan stoknya
  const oldMedicines = await tx.recordMedicine.findMany({
    where: { recordId },
    include: {
      movements: {
        where: { tipe: "KELUAR" },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  // Filter input obat baru yang valid (punya nama)
  const validBaru = obatBaruList.filter((b) => Boolean(b.namaObat?.trim()));
  const matchedOldIds = new Set<string>();

  for (const baru of validBaru) {
    const medId = baru.medicineId?.trim() || null;
    const isFromStock = Boolean(medId);

    // Cari entri lama yang cocok (berdasarkan medicineId atau namaObat)
    const matchedOld = oldMedicines.find((old) => {
      if (matchedOldIds.has(old.id)) return false;
      if (medId && old.medicineId === medId) return true;
      if (!medId && !old.medicineId && old.namaObat.toLowerCase() === baru.namaObat.trim().toLowerCase()) {
        return true;
      }
      return false;
    });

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
      const inputJumlah = baru.jumlah
        ? String(baru.jumlah)
        : baru.jumlahKeluar !== undefined && baru.jumlahKeluar !== null
          ? String(baru.jumlahKeluar)
          : "1";
      const inputSatuan = baru.satuan?.trim() || med.satuan;

      const pengurangan = hitungPenguranganStok({
        isCustom: false,
        satuanStok: med.satuan,
        stokTersedia,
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
        const jumlahKeluarLama = matchedOld.jumlahKeluar ?? 0;
        const delta = jumlahKeluarBaru - jumlahKeluarLama;

        if (delta > 0) {
          // Penambahan: keluarkan tambahan via FEFO
          hasStockChange = true;
          affectedMedicineIds.add(medId);
          await keluarkanStok(tx, medId, delta, matchedOld.id);
        } else if (delta < 0) {
          // Pengurangan: kembalikan ke batch asal
          hasStockChange = true;
          affectedMedicineIds.add(medId);
          let sisaHarusKembali = Math.abs(delta);

          for (const mov of matchedOld.movements) {
            if (sisaHarusKembali <= 0) break;
            if (!mov.batchId) continue;

            const kembalikan = Math.min(sisaHarusKembali, mov.jumlah);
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
                recordMedicineId: matchedOld.id,
                tipe: "MASUK",
                alasan: "KOREKSI",
                jumlah: kembalikan,
                catatan: `Koreksi pengurangan obat kunjungan (${recordId})`,
              },
            });
            sisaHarusKembali -= kembalikan;
          }
        }

        // Perbarui entri RecordMedicine lama
        await tx.recordMedicine.update({
          where: { id: matchedOld.id },
          data: {
            jumlahKeluar: jumlahKeluarBaru,
            jumlah: jumlahTextBaru,
            aturanPakai: baru.aturanPakai?.trim() || null,
          },
        });
      } else {
        // Obat stok baru ditambahkan ke kunjungan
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

    // Jika memiliki mutasi keluar, kembalikan seluruhnya ke batch asal
    if (old.medicineId && old.movements.length > 0) {
      hasStockChange = true;
      affectedMedicineIds.add(old.medicineId);

      for (const mov of old.movements) {
        if (!mov.batchId) continue;
        await tx.stockBatch.update({
          where: { id: mov.batchId },
          data: { jumlahSisa: { increment: mov.jumlah } },
        });
        await tx.medicine.update({
          where: { id: old.medicineId },
          data: { stok: { increment: mov.jumlah } },
        });
        await tx.stockMovement.create({
          data: {
            medicineId: old.medicineId,
            batchId: mov.batchId,
            recordMedicineId: null, // dilepas agar RecordMedicine bisa dihapus aman
            tipe: "MASUK",
            alasan: "KOREKSI",
            jumlah: mov.jumlah,
            catatan: `Koreksi penghapusan obat dari kunjungan (${recordId})`,
          },
        });
      }

      // Lepaskan tautan mutasi sebelum menghapus RecordMedicine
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

