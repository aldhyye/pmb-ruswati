import { prisma } from "@/lib/prisma";
import { getTodayJakartaYmd, parsePureUtcDate, formatUtcToYmd } from "@/lib/pregnancy";
import { presetPeriode, batasHariWib } from "@/lib/periode";
import { dapatkanTujuhHariTerakhirWib } from "@/lib/waktu-wib";
import {
  hitungStokTersedia,
  hitungStokKedaluwarsa,
  kedaluwarsaTerdekat,
  statusStok,
  statusKedaluwarsa,
  type StatusStok,
  type StatusKedaluwarsa,
} from "@/lib/stok";
import { buatRingkasanKunjungan } from "@/lib/kunjungan-summary";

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

export interface UrgentMedicineItem {
  id: string;
  nama: string;
  satuan: string;
  stokTersedia: number;
  stokKedaluwarsa: number;
  batasMinimum: number;
  statusStok: StatusStok;
  statusKedaluwarsa: StatusKedaluwarsa;
  urgencyRank: number; // 1: Kedaluwarsa, 2: Habis, 3: Hampir, 4: Menipis
  urgencyLabel: string;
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

export interface ChartDayItem {
  ymd: string;
  labelHari: string;
  tanggalHari: string;
  count: number;
  isHariIni: boolean;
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

  // Jalankan query secara paralel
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
    prisma.medicine.findMany({
      where: { aktif: true },
      select: {
        batasMinimum: true,
        batches: {
          select: { kedaluwarsa: true, jumlahSisa: true },
        },
      },
    }),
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
    take: 5,
    orderBy: { createdAt: "desc" },
    include: {
      patient: {
        select: { id: true, nama: true, rmSeq: true },
      },
      anc: true,
      imunisasi: {
        include: { doses: true },
      },
      kb: true,
      umum: true,
    },
  });

  return records.map((r) => {
    const jamStr = new Intl.DateTimeFormat("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: "Asia/Jakarta",
    })
      .format(r.createdAt)
      .replace(".", ":");

    return {
      id: r.id,
      patientId: r.patient.id,
      patientNama: r.patient.nama,
      patientRmSeq: r.patient.rmSeq,
      jenis: r.jenis,
      ringkasan: buatRingkasanKunjungan(r),
      jamWib: `${jamStr} WIB`,
    };
  });
}

/**
 * Mengambil maksimal 5 obat paling mendesak untuk panel kanan beranda.
 * Urutan: kedaluwarsa, habis, hampir kedaluwarsa, menipis.
 */
export async function getBerandaObatMendesak(): Promise<UrgentMedicineItem[]> {
  const medicines = await prisma.medicine.findMany({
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
  });

  const urgentList: UrgentMedicineItem[] = [];

  for (const med of medicines) {
    const stokTersedia = hitungStokTersedia(med.batches);
    const stokKedaluwarsa = hitungStokKedaluwarsa(med.batches);
    const terdekat = kedaluwarsaTerdekat(med.batches);
    const sStok = statusStok(stokTersedia, med.batasMinimum);
    const sExp = statusKedaluwarsa(terdekat);

    let rank = 99;
    let label = "";

    if (stokKedaluwarsa > 0) {
      rank = 1;
      label = "Kedaluwarsa";
    } else if (stokTersedia === 0) {
      rank = 2;
      label = "Stok Habis";
    } else if (sExp === "hampir") {
      rank = 3;
      label = "Hampir Exp";
    } else if (sStok === "menipis") {
      rank = 4;
      label = "Stok Menipis";
    }

    if (rank <= 4) {
      urgentList.push({
        id: med.id,
        nama: med.nama,
        satuan: med.satuan,
        stokTersedia,
        stokKedaluwarsa,
        batasMinimum: med.batasMinimum,
        statusStok: sStok,
        statusKedaluwarsa: sExp,
        urgencyRank: rank,
        urgencyLabel: label,
      });
    }
  }

  // Urutkan berdasarkan tingkat urgensi naik (1 -> 2 -> 3 -> 4)
  urgentList.sort((a, b) => a.urgencyRank - b.urgencyRank);

  return urgentList.slice(0, 5);
}

/**
 * Mengambil data kunjungan 7 hari terakhir untuk grafik batang SVG.
 */
export async function getBerandaChart7Hari(): Promise<ChartDayItem[]> {
  const todayYmd = getTodayJakartaYmd();
  const days = dapatkanTujuhHariTerakhirWib(todayYmd);

  const startUtc = parsePureUtcDate(days[0].ymd);
  const endUtc = parsePureUtcDate(days[6].ymd);

  const records = await prisma.medicalRecord.findMany({
    where: {
      tanggal: { gte: startUtc, lte: endUtc },
    },
    select: {
      tanggal: true,
    },
  });

  // Petakan jumlah per tanggal YMD
  const countMap = new Map<string, number>();
  for (const r of records) {
    const ymd = formatUtcToYmd(r.tanggal);
    countMap.set(ymd, (countMap.get(ymd) || 0) + 1);
  }

  return days.map((d) => ({
    ...d,
    count: countMap.get(d.ymd) || 0,
  }));
}
