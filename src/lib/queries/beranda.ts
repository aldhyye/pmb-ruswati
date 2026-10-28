import { prisma } from "@/lib/prisma";
import { getTodayJakartaYmd, parsePureUtcDate } from "@/lib/pregnancy";
import { presetPeriode, batasHariWib } from "@/lib/periode";
import { UKURAN_HALAMAN_KARTU } from "@/lib/paginasi";
import {
  hitungStokTersedia,
  hitungStokKedaluwarsa,
  kedaluwarsaTerdekat,
  statusStok,
  statusKedaluwarsa,
} from "@/lib/stok";
import { buatRingkasanKunjungan } from "@/lib/kunjungan-summary";
import { formatJamWib } from "@/lib/format";
import { getObatAktifDenganBatch } from "@/lib/queries/obat-aktif";

export interface BerandaStats {
  kunjunganHariIniTotal: number;
  kunjunganHariIniBreakdown: {
    anc: number;
    imunisasi: number;
    kb: number;
    umum: number;
  };
  kunjunganBulanIniTotal: number;
  pasienBaruBulanIniTotal: number;
  stokPerluPerhatianTotal: number;
}

export interface KunjunganHariIniItem {
  id: string;
  patientId: string;
  patientNama: string;
  patientRmSeq: number;
  jenis: "ANC" | "IMUNISASI" | "KB" | "UMUM";
  ringkasan: string;
  jamWib: string;
}

/**
 * Mengambil ringkasan 4 kartu angka beranda bidan.
 */
export async function getBerandaStats(): Promise<BerandaStats> {
  const todayYmd = getTodayJakartaYmd();
  const todayUtc = parsePureUtcDate(todayYmd);

  const bulanIni = presetPeriode("bulan-ini", todayYmd);
  const bulanIniStartUtc = parsePureUtcDate(bulanIni.dari);
  const bulanIniEndUtc = parsePureUtcDate(bulanIni.sampai);
  const pasienBulanIniBounds = batasHariWib(bulanIni.dari, bulanIni.sampai);

  // Jalankan query secara paralel (getObatAktifDenganBatch dipakai bersama dengan PerluPerhatianSection)
  const [
    todayRecords,
    kunjunganBulanIniTotal,
    pasienBaruBulanIniTotal,
    medicines,
  ] = await Promise.all([
    prisma.medicalRecord.findMany({
      where: { tanggal: todayUtc },
      select: { jenis: true },
    }),
    prisma.medicalRecord.count({
      where: {
        tanggal: { gte: bulanIniStartUtc, lte: bulanIniEndUtc },
      },
    }),
    prisma.patient.count({
      where: {
        aktif: true,
        createdAt: {
          gte: pasienBulanIniBounds.gte,
          lt: pasienBulanIniBounds.lt,
        },
      },
    }),
    getObatAktifDenganBatch(),
  ]);

  const breakdown = { anc: 0, imunisasi: 0, kb: 0, umum: 0 };
  for (const r of todayRecords) {
    if (r.jenis === "ANC") breakdown.anc += 1;
    else if (r.jenis === "IMUNISASI") breakdown.imunisasi += 1;
    else if (r.jenis === "KB") breakdown.kb += 1;
    else if (r.jenis === "UMUM") breakdown.umum += 1;
  }

  let stokPerluPerhatianTotal = 0;
  for (const med of medicines) {
    const tersedia = hitungStokTersedia(med.batches);
    const kedaluwarsa = hitungStokKedaluwarsa(med.batches);
    const terdekat = kedaluwarsaTerdekat(med.batches);
    const sStok = statusStok(tersedia, med.batasMinimum);
    const sExp = statusKedaluwarsa(terdekat);

    // Kriteria perlu perhatian: kedaluwarsa, habis, hampir, atau menipis
    if (
      kedaluwarsa > 0 ||
      tersedia === 0 ||
      sExp === "hampir" ||
      sStok === "menipis"
    ) {
      stokPerluPerhatianTotal += 1;
    }
  }

  return {
    kunjunganHariIniTotal: todayRecords.length,
    kunjunganHariIniBreakdown: breakdown,
    kunjunganBulanIniTotal,
    pasienBaruBulanIniTotal,
    stokPerluPerhatianTotal,
  };
}

/**
 * Mengambil maksimal 5 kunjungan hari ini untuk panel kiri beranda.
 */
export async function getBerandaKunjunganHariIni(): Promise<KunjunganHariIniItem[]> {
  const todayYmd = getTodayJakartaYmd();
  const todayUtc = parsePureUtcDate(todayYmd);

  const records = await prisma.medicalRecord.findMany({
    where: { tanggal: todayUtc },
    take: UKURAN_HALAMAN_KARTU,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      jenis: true,
      keluhan: true,
      tindakan: true,
      createdAt: true,
      patient: {
        select: { id: true, nama: true, rmSeq: true },
      },
      anc: {
        select: { usiaKehamilanMinggu: true, sistolik: true, diastolik: true },
      },
      imunisasi: {
        select: {
          doses: {
            select: { jenisVaksin: true, dosisKe: true },
          },
        },
      },
      kb: {
        select: { metode: true, statusAkseptor: true },
      },
      umum: {
        select: { diagnosis: true },
      },
    },
  });

  return records.map((r) => ({
    id: r.id,
    patientId: r.patient.id,
    patientNama: r.patient.nama,
    patientRmSeq: r.patient.rmSeq,
    jenis: r.jenis,
    ringkasan: buatRingkasanKunjungan(r),
    jamWib: formatJamWib(r.createdAt),
  }));
}
