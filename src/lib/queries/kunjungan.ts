import { prisma } from "@/lib/prisma";
import {
  hitungPaginasi,
  parseHalaman,
  parseUkuran,
  UKURAN_HALAMAN_BARIS,
  type PaginasiResult,
} from "@/lib/paginasi";
import { rentangTanggalMurni, parsePeriode, getTodayJakartaYmd } from "@/lib/periode";
import { parseSearchRm } from "@/lib/nomor-rm";
import { parseKategoriUmur, type KategoriUmur } from "@/lib/kategori-umur";
import { hitungUsia, formatUsia } from "@/lib/usia";
import { getKunjunganIdsWithAgeFilter } from "./kunjungan-raw";
import type { JenisKunjungan } from "@/generated/prisma/client";
import { buatRingkasanKunjungan } from "@/lib/kunjungan-summary";

export { buatRingkasanKunjungan };
export { getKunjunganHariIni } from "./kunjungan-hari-ini";

export interface RegisterKunjunganItem {
  id: string;
  patientId: string;
  tanggal: Date;
  createdAt: Date;
  jenis: JenisKunjungan;
  keluhan: string | null;
  tindakan: string | null;
  ringkasan: string;
  usiaDisplay: string;
  patient: {
    id: string;
    nama: string;
    rmSeq: number;
    tanggalLahir: Date;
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
  usiaAktif: KategoriUmur | null;
  q: string;
}

export interface RegisterKunjunganParams {
  halaman?: string | number | null;
  ukuran?: string | number | null;
  dari?: string | null;
  sampai?: string | null;
  jenis?: string | null;
  usia?: string | null;
  q?: string | null;
}

const SELECT_KUNJUNGAN_FIELDS = {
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
      tanggalLahir: true,
    },
  },
  anc: { select: { usiaKehamilanMinggu: true, sistolik: true, diastolik: true } },
  imunisasi: { select: { doses: { select: { jenisVaksin: true, dosisKe: true } } } },
  kb: { select: { metode: true, statusAkseptor: true } },
  umum: { select: { diagnosis: true } },
} as const;

/**
 * Ambil daftar register seluruh kunjungan dengan filter periode, jenis, usia, pencarian nama/no RM.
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
  const usiaAktif = parseKategoriUmur(params.usia);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const baseWhere: any = {
    tanggal: rentangTanggalMurni(dari, sampai),
  };

  if (q) {
    const searchRm = parseSearchRm(q);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const patientFilters: any[] = [{ nama: { contains: q, mode: "insensitive" } }];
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

  type FetchedRecord = Awaited<
    ReturnType<typeof prisma.medicalRecord.findMany<{ select: typeof SELECT_KUNJUNGAN_FIELDS }>>
  >[number];

  let records: FetchedRecord[] = [];
  let paginasi: PaginasiResult;

  if (usiaAktif) {
    const dateRange = rentangTanggalMurni(dari, sampai);
    const rawSkip = (halaman - 1) * ukuran;

    const { ids, totalCount: ageFilteredTotal } = await getKunjunganIdsWithAgeFilter({
      kategori: usiaAktif,
      startDate: dateRange.gte,
      endDate: dateRange.lte,
      jenis: jenisAktif !== "SEMUA" ? (jenisAktif as JenisKunjungan) : undefined,
      q: q || undefined,
      skip: rawSkip,
      take: ukuran,
    });

    paginasi = hitungPaginasi({
      total: ageFilteredTotal,
      halaman,
      ukuran,
    });

    if (ids.length > 0) {
      const fetched = await prisma.medicalRecord.findMany({
        where: { id: { in: ids } },
        select: SELECT_KUNJUNGAN_FIELDS,
      });
      const map = new Map(fetched.map((r) => [r.id, r]));
      records = ids.map((id) => map.get(id)).filter((r): r is FetchedRecord => Boolean(r));
    }
  } else {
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

    paginasi = hitungPaginasi({
      total: countForPage,
      halaman,
      ukuran,
    });

    records = await prisma.medicalRecord.findMany({
      where: tableWhere,
      skip: paginasi.skip,
      take: paginasi.take,
      orderBy: [{ tanggal: "desc" }, { createdAt: "desc" }],
      select: SELECT_KUNJUNGAN_FIELDS,
    });
  }

  const items: RegisterKunjunganItem[] = records.map((r) => {
    const usia = hitungUsia(r.patient.tanggalLahir, r.tanggal);
    return {
      id: r.id,
      patientId: r.patientId,
      tanggal: r.tanggal,
      createdAt: r.createdAt,
      jenis: r.jenis,
      keluhan: r.keluhan,
      tindakan: r.tindakan,
      ringkasan: buatRingkasanKunjungan(r),
      usiaDisplay: formatUsia(usia),
      patient: r.patient,
    };
  });

  return {
    items,
    summary,
    paginasi,
    dari,
    sampai,
    jenisAktif,
    usiaAktif,
    q,
  };
}
