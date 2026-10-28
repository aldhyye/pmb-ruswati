import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { hitungStokTersedia, kedaluwarsaTerdekat } from "@/lib/stok";

export interface ObatAktifBatchItem {
  id: string;
  nama: string;
  satuan: string;
  batasMinimum: number;
  batches: Array<{ kedaluwarsa: Date | null; jumlahSisa: number }>;
}

let turnObatAktifPromise: Promise<ObatAktifBatchItem[]> | null = null;

/**
 * Mengambil daftar obat aktif beserta batch-nya (dibungkus React cache() + deduplikasi in-flight
 * agar getBerandaStats dan getBerandaPerluPerhatian di /bidan berbagi satu kueri).
 */
export const getObatAktifDenganBatch = cache(
  async (): Promise<ObatAktifBatchItem[]> => {
    if (turnObatAktifPromise) {
      return turnObatAktifPromise;
    }
    turnObatAktifPromise = prisma.medicine
      .findMany({
        where: { aktif: true },
        select: {
          id: true,
          nama: true,
          satuan: true,
          batasMinimum: true,
          batches: {
            select: { kedaluwarsa: true, jumlahSisa: true },
          },
        },
      })
      .finally(() => {
        turnObatAktifPromise = null;
      });
    return turnObatAktifPromise;
  },
);

export interface ActiveMedicineOption {
  id: string;
  nama: string;
  satuan: string;
  stokTersedia: number;
  kedaluwarsaTerdekat: string | null;
  batasMinimum: number;
}

/**
 * Mengambil semua obat aktif (maks 1000) beserta stok tersedia dan kedaluwarsa terdekat
 * untuk keperluan penulisan resep/pemberian obat pada kunjungan.
 */
export async function getActiveMedicinesForPrescription(): Promise<ActiveMedicineOption[]> {
  const meds = await prisma.medicine.findMany({
    where: { aktif: true },
    take: 1000,
    include: {
      batches: {
        where: { jumlahSisa: { gt: 0 } },
        select: { id: true, kedaluwarsa: true, jumlahSisa: true },
      },
    },
    orderBy: { nama: "asc" },
  });

  return meds.map((m) => {
    const stokTersedia = hitungStokTersedia(m.batches);
    const terdekat = kedaluwarsaTerdekat(m.batches);
    return {
      id: m.id,
      nama: m.nama,
      satuan: m.satuan,
      stokTersedia,
      kedaluwarsaTerdekat: terdekat ? terdekat.toISOString() : null,
      batasMinimum: m.batasMinimum,
    };
  });
}
