import { prisma } from "@/lib/prisma";
import { hitungPaginasi, parseHalaman, parseUkuran, UKURAN_HALAMAN_BARIS, type PaginasiResult } from "@/lib/paginasi";
import { rentangTanggalMurni, parsePeriode, getTodayJakartaYmd } from "@/lib/periode";
import { parseSearchRm } from "@/lib/nomor-rm";
import type { JenisKunjungan } from "@/generated/prisma/client";

export interface RegisterKunjunganItem {
  id: string;
  patientId: string;
  tanggal: Date;
  createdAt: Date;
  jenis: JenisKunjungan;
  keluhan: string | null;
  tindakan: string | null;
  ringkasan: string;
  patient: {
    id: string;
    nama: string;
    rmSeq: number;
  };
}

export interface RegisterKunjunganSummary {
  total: number;
  anc: number;
  imunisasi: number;
  kb: number;
  umum: number;
}

export interface RegisterKunjunganResult {
  items: RegisterKunjunganItem[];
  summary: RegisterKunjunganSummary;
  paginasi: PaginasiResult;
  dari: string;
  sampai: string;
  jenisAktif: string;
  q: string;
}

export interface RegisterKunjunganParams {
  halaman?: string | number | null;
  ukuran?: string | number | null;
  dari?: string | null;
  sampai?: string | null;
  jenis?: string | null;
  q?: string | null;
}

import { buatRingkasanKunjungan } from "@/lib/kunjungan-summary";

export { buatRingkasanKunjungan };

/**
 * Ambil daftar register seluruh kunjungan dengan filter periode, jenis, pencarian nama/no RM,
 * serta ringkasan jumlah per jenis secara paralel.
 */
export async function getRegisterKunjungan(
  params: RegisterKunjunganParams,
): Promise<RegisterKunjunganResult> {
  const todayYmd = getTodayJakartaYmd();
  const parsedPeriode = parsePeriode({
    dari: params.dari || undefined,
    sampai: params.sampai || undefined,
  });

  const dari = parsedPeriode.dari ?? todayYmd;
  const sampai = parsedPeriode.sampai ?? todayYmd;
  const halaman = parseHalaman(params.halaman);
  const ukuran = parseUkuran(params.ukuran, UKURAN_HALAMAN_BARIS);
  const q = (params.q ?? "").trim();
  const rawJenis = (params.jenis ?? "").trim().toUpperCase();
  const validJenisList: JenisKunjungan[] = ["ANC", "IMUNISASI", "KB", "UMUM"];
  const jenisAktif = validJenisList.includes(rawJenis as JenisKunjungan) ? rawJenis : "SEMUA";

  // Kondisi pencarian pasien berdasarkan nama atau no RM
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const baseWhere: any = {
    tanggal: rentangTanggalMurni(dari, sampai),
  };

  if (q) {
    const searchRm = parseSearchRm(q);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const patientFilters: any[] = [
      { nama: { contains: q, mode: "insensitive" } },
    ];
    if (searchRm !== null) {
      patientFilters.push({ rmSeq: searchRm });
    }
    baseWhere.patient = { OR: patientFilters };
  }

  // Hitung jumlah per jenis untuk periode terpilih secara paralel
  const [totalCount, ancCount, imunisasiCount, kbCount, umumCount] = await Promise.all([
    prisma.medicalRecord.count({ where: baseWhere }),
    prisma.medicalRecord.count({ where: { ...baseWhere, jenis: "ANC" } }),
    prisma.medicalRecord.count({ where: { ...baseWhere, jenis: "IMUNISASI" } }),
    prisma.medicalRecord.count({ where: { ...baseWhere, jenis: "KB" } }),
    prisma.medicalRecord.count({ where: { ...baseWhere, jenis: "UMUM" } }),
  ]);

  const summary: RegisterKunjunganSummary = {
    total: totalCount,
    anc: ancCount,
    imunisasi: imunisasiCount,
    kb: kbCount,
    umum: umumCount,
  };

  // Filter kueri tabel (jika filter jenis tertentu aktif)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const tableWhere: any = { ...baseWhere };
  let countForPage = totalCount;
  if (jenisAktif !== "SEMUA") {
    tableWhere.jenis = jenisAktif as JenisKunjungan;
    if (jenisAktif === "ANC") countForPage = ancCount;
    else if (jenisAktif === "IMUNISASI") countForPage = imunisasiCount;
    else if (jenisAktif === "KB") countForPage = kbCount;
    else if (jenisAktif === "UMUM") countForPage = umumCount;
  }

  const paginasi = hitungPaginasi({
    total: countForPage,
    halaman,
    ukuran,
  });

  const records = await prisma.medicalRecord.findMany({
    where: tableWhere,
    skip: paginasi.skip,
    take: paginasi.take,
    orderBy: [{ tanggal: "desc" }, { createdAt: "desc" }],
    select: {
      id: true,
      patientId: true,
      tanggal: true,
      createdAt: true,
      jenis: true,
      keluhan: true,
      tindakan: true,
      patient: {
        select: {
          id: true,
          nama: true,
          rmSeq: true,
        },
      },
      anc: {
        select: {
          usiaKehamilanMinggu: true,
          sistolik: true,
          diastolik: true,
        },
      },
      imunisasi: {
        select: {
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
        },
      },
      umum: {
        select: {
          diagnosis: true,
        },
      },
    },
  });

  const items: RegisterKunjunganItem[] = records.map((r) => ({
    id: r.id,
    patientId: r.patientId,
    tanggal: r.tanggal,
    createdAt: r.createdAt,
    jenis: r.jenis,
    keluhan: r.keluhan,
    tindakan: r.tindakan,
    ringkasan: buatRingkasanKunjungan(r),
    patient: r.patient,
  }));

  return {
    items,
    summary,
    paginasi,
    dari,
    sampai,
    jenisAktif,
    q,
  };
}

/**
 * Ambil daftar kunjungan hari ini untuk beranda bidan (maksimal limit baris).
 */
export async function getKunjunganHariIni(limit = 5) {
  const todayYmd = getTodayJakartaYmd();
  const where = {
    tanggal: rentangTanggalMurni(todayYmd, todayYmd),
  };

  const [totalHariIni, records] = await Promise.all([
    prisma.medicalRecord.count({ where }),
    prisma.medicalRecord.findMany({
      where,
      take: limit,
      orderBy: [{ createdAt: "desc" }],
      select: {
        id: true,
        patientId: true,
        tanggal: true,
        createdAt: true,
        jenis: true,
        keluhan: true,
        tindakan: true,
        patient: {
          select: {
            id: true,
            nama: true,
            rmSeq: true,
          },
        },
        anc: {
          select: {
            usiaKehamilanMinggu: true,
            sistolik: true,
            diastolik: true,
          },
        },
        imunisasi: {
          select: {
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
          },
        },
        umum: {
          select: {
            diagnosis: true,
          },
        },
      },
    }),
  ]);

  return {
    totalHariIni,
    items: records.map((r) => ({
      id: r.id,
      patientId: r.patientId,
      tanggal: r.tanggal,
      createdAt: r.createdAt,
      jenis: r.jenis,
      ringkasan: buatRingkasanKunjungan(r),
      patient: r.patient,
    })),
  };
}
