import { prisma } from "@/lib/prisma";
import { parsePureUtcDate } from "@/lib/pregnancy";
import type { JenisKunjungan } from "@/generated/prisma/client";

export interface DaftarRiwayatFilter {
  patientId: string;
  halaman?: number;
  ukuran?: number;
  jenis?: string;
  dari?: string;
  sampai?: string;
}

export interface RiwayatDaftarItem {
  id: string;
  tanggal: Date;
  jenis: JenisKunjungan;
  ringkasan: string;
}

export interface DaftarRiwayatResult {
  items: RiwayatDaftarItem[];
  total: number;
  halaman: number;
  totalHalaman: number;
}

/**
 * Mengambil daftar riwayat pemeriksaan pasien.
 * Filter wajib menyertakan patientId yang diturunkan dari requirePasienTertaut().
 */
export async function getDaftarRiwayatPasien({
  patientId,
  halaman = 1,
  ukuran = 5,
  jenis,
  dari,
  sampai,
}: DaftarRiwayatFilter): Promise<DaftarRiwayatResult> {
  const skip = (Math.max(1, halaman) - 1) * ukuran;

  const where: Record<string, unknown> = {
    patientId,
  };

  if (jenis && jenis !== "SEMUA") {
    where.jenis = jenis;
  }

  if (dari || sampai) {
    const tanggalFilter: { gte?: Date; lte?: Date } = {};
    if (dari) {
      tanggalFilter.gte = parsePureUtcDate(dari);
    }
    if (sampai) {
      const dSampai = parsePureUtcDate(sampai);
      tanggalFilter.lte = new Date(dSampai.getTime() + 24 * 60 * 60 * 1000 - 1);
    }
    where.tanggal = tanggalFilter;
  }

  const [total, records] = await Promise.all([
    prisma.medicalRecord.count({ where }),
    prisma.medicalRecord.findMany({
      where,
      orderBy: { tanggal: "desc" },
      skip,
      take: ukuran,
      select: {
        id: true,
        tanggal: true,
        jenis: true,
        tindakan: true,
        anc: { select: { usiaKehamilanMinggu: true } },
        imunisasi: { select: { jenisVaksin: true } },
        kb: { select: { metode: true } },
        umum: { select: { diagnosis: true } },
      },
    }),
  ]);

  const items: RiwayatDaftarItem[] = records.map((rec) => {
    let ringkasan = "-";
    if (rec.jenis === "ANC" && rec.anc) {
      ringkasan = `Pemeriksaan Kehamilan (${rec.anc.usiaKehamilanMinggu} minggu)`;
    } else if (rec.jenis === "IMUNISASI" && rec.imunisasi) {
      ringkasan = `Imunisasi ${rec.imunisasi.jenisVaksin || "Anak"}`;
    } else if (rec.jenis === "KB" && rec.kb) {
      ringkasan = `Pelayanan KB ${rec.kb.metode}`;
    } else if (rec.jenis === "UMUM" && rec.umum) {
      ringkasan = rec.umum.diagnosis
        ? `Diagnosis: ${rec.umum.diagnosis}`
        : rec.tindakan || "Pemeriksaan Umum";
    }

    return {
      id: rec.id,
      tanggal: rec.tanggal,
      jenis: rec.jenis,
      ringkasan,
    };
  });

  return {
    items,
    total,
    halaman,
    totalHalaman: Math.max(1, Math.ceil(total / ukuran)),
  };
}

/**
 * Mengambil detail rekam medis ramah awam untuk portal pasien.
 * SELALU memfilter patient.userId = userId untuk mencegah IDOR.
 * Catatan internal bidan (catatan) TIDAK PERNAH diambil.
 */
export async function getDetailRiwayatPasien(
  recordId: string,
  userId: string,
) {
  const record = await prisma.medicalRecord.findFirst({
    where: {
      id: recordId,
      patient: {
        userId,
      },
    },
    select: {
      id: true,
      tanggal: true,
      jenis: true,
      keluhan: true,
      tindakan: true,
      anc: {
        select: {
          hpht: true,
          hpl: true,
          usiaKehamilanMinggu: true,
          sistolik: true,
          diastolik: true,
          beratBadanKg: true,
          tinggiBadanCm: true,
          lilaCm: true,
          statusTd: true,
          tinggiFundusCm: true,
          djj: true,
        },
      },
      imunisasi: {
        select: {
          jenisVaksin: true,
          beratBadanKg: true,
          tinggiBadanCm: true,
          lingkarKepalaCm: true,
          tanggalBerikutnya: true,
          doses: {
            select: {
              jenisVaksin: true,
              dosisKe: true,
            },
          },
        },
      },
      kb: {
        select: {
          metode: true,
          statusAkseptor: true,
          sistolik: true,
          diastolik: true,
          beratBadanKg: true,
          tanggalKembali: true,
        },
      },
      umum: {
        select: {
          sistolik: true,
          diastolik: true,
          suhuC: true,
          nadi: true,
          napas: true,
          beratBadanKg: true,
          diagnosis: true,
        },
      },
      obat: {
        select: {
          namaObat: true,
          jumlah: true,
          aturanPakai: true,
        },
      },
    },
  });

  return record;
}
