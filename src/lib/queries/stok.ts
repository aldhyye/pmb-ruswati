import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import { alokasiFefo } from "@/lib/stok";
import { parsePureUtcDate } from "@/lib/pregnancy";
import type { AlasanStok } from "@/generated/prisma/client";

export interface CatatStokMasukParams {
  medicineId: string;
  jumlah: number;
  kedaluwarsa?: string | Date | null;
  alasan?: AlasanStok;
  catatan?: string | null;
}

export interface KoreksiStokParams {
  batchId: string;
  jenis: "TAMBAH" | "KURANGI";
  jumlah: number;
  alasan: "KOREKSI" | "RUSAK_KEDALUWARSA";
  catatan: string;
}

/**
 * Mencatat stok masuk dalam satu transaksi database:
 * 1. Membuat StockBatch baru.
 * 2. Membuat StockMovement tipe MASUK.
 * 3. Menambahkan stok total pada Medicine.
 */
export async function catatStokMasuk(
  params: CatatStokMasukParams,
  txClient?: Prisma.TransactionClient,
) {
  const { medicineId, jumlah, kedaluwarsa, alasan = "PEMBELIAN", catatan } = params;

  if (jumlah <= 0 || !Number.isInteger(jumlah)) {
    throw new Error("Jumlah stok masuk harus bilangan bulat positif");
  }

  const expDate = kedaluwarsa ? parsePureUtcDate(kedaluwarsa) : null;

  const runWithTx = async (tx: Prisma.TransactionClient) => {
    const med = await tx.medicine.findUnique({
      where: { id: medicineId },
      select: { id: true, nama: true },
    });
    if (!med) {
      throw new Error("Obat tidak ditemukan");
    }

    const batch = await tx.stockBatch.create({
      data: {
        medicineId,
        kedaluwarsa: expDate,
        jumlahAwal: jumlah,
        jumlahSisa: jumlah,
      },
    });

    const movement = await tx.stockMovement.create({
      data: {
        medicineId,
        batchId: batch.id,
        tipe: "MASUK",
        alasan,
        jumlah,
        kedaluwarsa: expDate,
        catatan: catatan?.trim() || null,
      },
    });

    await tx.medicine.update({
      where: { id: medicineId },
      data: {
        stok: { increment: jumlah },
      },
    });

    return { batch, movement };
  };

  if (txClient) {
    return runWithTx(txClient);
  }
  return prisma.$transaction(runWithTx);
}

/**
 * Mengeluarkan stok obat dengan metode FEFO di dalam transaksi pemanggil:
 * 1. Menghitung alokasi batch dengan alokasiFefo.
 * 2. Mengurangi jumlahSisa tiap batch dengan updateMany (syarat jumlahSisa >= ambil).
 *    Bila count bukan 1, lempar galat konflik.
 * 3. Mengurangi stok total pada Medicine (syarat stok >= jumlah).
 * 4. Membuat StockMovement tipe KELUAR (alasan PEMAKAIAN_PASIEN) per batch.
 */
export async function keluarkanStok(
  tx: Prisma.TransactionClient,
  medicineId: string,
  jumlah: number,
  recordMedicineId: string,
) {
  if (jumlah <= 0 || !Number.isInteger(jumlah)) {
    throw new Error("Jumlah obat yang dikeluarkan harus bilangan bulat positif");
  }

  const med = await tx.medicine.findUnique({
    where: { id: medicineId },
    select: {
      id: true,
      nama: true,
      stok: true,
      batches: {
        where: { jumlahSisa: { gt: 0 } },
        select: {
          id: true,
          kedaluwarsa: true,
          jumlahSisa: true,
        },
      },
    },
  });

  if (!med) {
    throw new Error("Obat tidak ditemukan");
  }

  // Hitung alokasi FEFO (melempar StokTidakCukupError bila stok tidak cukup)
  const alokasi = alokasiFefo(med.batches, jumlah);

  // Kurangi jumlahSisa tiap batch secara atomik dengan syarat jumlahSisa >= ambil
  for (const item of alokasi) {
    const batchUpdate = await tx.stockBatch.updateMany({
      where: {
        id: item.batchId,
        jumlahSisa: { gte: item.ambil },
      },
      data: {
        jumlahSisa: { decrement: item.ambil },
      },
    });

    if (batchUpdate.count !== 1) {
      throw new Error(
        `Konflik persaingan stok pada obat ${med.nama}. Stok batch telah berubah, silakan coba lagi.`,
      );
    }
  }

  // Kurangi total stok pada tabel Medicine
  const medUpdate = await tx.medicine.updateMany({
    where: {
      id: medicineId,
      stok: { gte: jumlah },
    },
    data: {
      stok: { decrement: jumlah },
    },
  });

  if (medUpdate.count !== 1) {
    throw new Error(
      `Total stok obat ${med.nama} tidak mencukupi untuk dikeluarkan.`,
    );
  }

  // Catat pergerakan stok keluar untuk setiap batch yang dialokasikan
  for (const item of alokasi) {
    await tx.stockMovement.create({
      data: {
        medicineId,
        batchId: item.batchId,
        recordMedicineId,
        tipe: "KELUAR",
        alasan: "PEMAKAIAN_PASIEN",
        jumlah: item.ambil,
      },
    });
  }

  return alokasi;
}

/**
 * Melakukan koreksi stok (tambah atau kurangi) pada batch tertentu:
 * - Catatan WAJIB diisi.
 * - Kurangi tidak boleh melebihi jumlahSisa batch.
 * - Seluruhnya berjalan dalam satu transaksi.
 */
export async function koreksiStok(params: KoreksiStokParams) {
  const { batchId, jenis, jumlah, alasan, catatan } = params;

  if (jumlah <= 0 || !Number.isInteger(jumlah)) {
    throw new Error("Jumlah koreksi harus berupa bilangan bulat positif lebih dari 0");
  }

  if (!catatan || !catatan.trim()) {
    throw new Error("Catatan koreksi stok wajib diisi");
  }

  return prisma.$transaction(async (tx) => {
    const batch = await tx.stockBatch.findUnique({
      where: { id: batchId },
      include: {
        medicine: {
          select: { id: true, nama: true, stok: true },
        },
      },
    });

    if (!batch) {
      throw new Error("Batch obat tidak ditemukan");
    }

    if (jenis === "TAMBAH") {
      await tx.stockBatch.update({
        where: { id: batchId },
        data: {
          jumlahSisa: { increment: jumlah },
        },
      });

      await tx.medicine.update({
        where: { id: batch.medicineId },
        data: {
          stok: { increment: jumlah },
        },
      });

      const movement = await tx.stockMovement.create({
        data: {
          medicineId: batch.medicineId,
          batchId: batch.id,
          tipe: "MASUK",
          alasan,
          jumlah,
          kedaluwarsa: batch.kedaluwarsa,
          catatan: catatan.trim(),
        },
      });

      return { batch, movement };
    }

    // Jenis: KURANGI
    if (jumlah > batch.jumlahSisa) {
      throw new Error(
        `Pengurangan (${jumlah}) melebihi sisa stok batch (${batch.jumlahSisa})`,
      );
    }

    const batchRes = await tx.stockBatch.updateMany({
      where: {
        id: batchId,
        jumlahSisa: { gte: jumlah },
      },
      data: {
        jumlahSisa: { decrement: jumlah },
      },
    });

    if (batchRes.count !== 1) {
      throw new Error("Sisa stok batch tidak mencukupi untuk dikurangi.");
    }

    const medRes = await tx.medicine.updateMany({
      where: {
        id: batch.medicineId,
        stok: { gte: jumlah },
      },
      data: {
        stok: { decrement: jumlah },
      },
    });

    if (medRes.count !== 1) {
      throw new Error("Total stok obat tidak mencukupi untuk dikurangi.");
    }

    const movement = await tx.stockMovement.create({
      data: {
        medicineId: batch.medicineId,
        batchId: batch.id,
        tipe: "KELUAR",
        alasan,
        jumlah,
        kedaluwarsa: batch.kedaluwarsa,
        catatan: catatan.trim(),
      },
    });

    return { batch, movement };
  });
}
