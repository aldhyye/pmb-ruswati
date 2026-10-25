import { prisma } from "@/lib/prisma";
import { hitungPaginasi, parseHalaman, parseUkuran, UKURAN_HALAMAN_KARTU, type PaginasiResult } from "@/lib/paginasi";
import { batasHariWib, parsePeriode, presetPeriode, getTodayJakartaYmd } from "@/lib/periode";
import { hitungKartuStok, type KartuStokResult } from "@/lib/kartu-stok";
import type { TipeStok, AlasanStok } from "@/generated/prisma/client";

export interface KartuStokItem {
  id: string;
  medicineId: string;
  tipe: TipeStok;
  alasan: AlasanStok;
  jumlah: number;
  catatan: string | null;
  createdAt: Date;
  batch: {
    id: string;
    kedaluwarsa: Date | null;
  } | null;
  recordMedicine: {
    record: {
      id: string;
      patientId: string;
      tanggal: Date;
      jenis: string;
      patient: {
        id: string;
        nama: string;
        rmSeq: number;
      };
    } | null;
  } | null;
}

export interface GetKartuStokParams {
  medicineId: string;
  dari?: string | null;
  sampai?: string | null;
  tipe?: string | null;
  alasan?: string | null;
  halaman?: string | number | null;
  ukuran?: string | number | null;
}

export interface GetKartuStokResult {
  items: KartuStokItem[];
  summary: KartuStokResult;
  paginasi: PaginasiResult;
  isInconsistent: boolean;
  stokTercatat: number;
  dari: string;
  sampai: string;
  tipeAktif: string;
  alasanAktif: string;
}

/**
 * Mengambil data kartu stok untuk obat tertentu dengan saldo awal, mutasi, dan verifikasi integritas.
 */
export async function getKartuStokObat(
  params: GetKartuStokParams,
): Promise<GetKartuStokResult> {
  const defaultRange = presetPeriode("30-hari");
  const parsedRange = parsePeriode({
    dari: params.dari || defaultRange.dari,
    sampai: params.sampai || defaultRange.sampai,
  });

  const dari = parsedRange.dari ?? defaultRange.dari;
  const sampai = parsedRange.sampai ?? defaultRange.sampai;
  const halaman = parseHalaman(params.halaman);
  const ukuran = parseUkuran(params.ukuran, UKURAN_HALAMAN_KARTU);

  const rawTipe = (params.tipe ?? "").trim().toUpperCase();
  const tipeAktif = rawTipe === "MASUK" || rawTipe === "KELUAR" ? rawTipe : "SEMUA";
  const rawAlasan = (params.alasan ?? "").trim().toUpperCase();
  const validAlasan: AlasanStok[] = [
    "STOK_AWAL",
    "PEMBELIAN",
    "PEMAKAIAN_PASIEN",
    "KOREKSI",
    "RUSAK_KEDALUWARSA",
  ];
  const alasanAktif = validAlasan.includes(rawAlasan as AlasanStok) ? rawAlasan : "SEMUA";

  const { gte: startUtc, lt: endUtc } = batasHariWib(dari, sampai);

  // Ambil data medicine untuk stok fisik tercatat
  const medicine = await prisma.medicine.findUnique({
    where: { id: params.medicineId },
    select: { stok: true },
  });
  const stokTercatat = medicine?.stok ?? 0;

  // 1. Hitung saldo awal (seluruh mutasi sebelum awal periode startUtc)
  const [priorMasuk, priorKeluar] = await Promise.all([
    prisma.stockMovement.aggregate({
      where: {
        medicineId: params.medicineId,
        tipe: "MASUK",
        createdAt: { lt: startUtc },
      },
      _sum: { jumlah: true },
    }),
    prisma.stockMovement.aggregate({
      where: {
        medicineId: params.medicineId,
        tipe: "KELUAR",
        createdAt: { lt: startUtc },
      },
      _sum: { jumlah: true },
    }),
  ]);

  const saldoAwal = (priorMasuk._sum.jumlah || 0) - (priorKeluar._sum.jumlah || 0);

  // 2. Hitung total masuk dan total keluar dalam periode
  const [periodMasuk, periodKeluar] = await Promise.all([
    prisma.stockMovement.aggregate({
      where: {
        medicineId: params.medicineId,
        tipe: "MASUK",
        createdAt: { gte: startUtc, lt: endUtc },
      },
      _sum: { jumlah: true },
    }),
    prisma.stockMovement.aggregate({
      where: {
        medicineId: params.medicineId,
        tipe: "KELUAR",
        createdAt: { gte: startUtc, lt: endUtc },
      },
      _sum: { jumlah: true },
    }),
  ]);

  const summary = hitungKartuStok(
    [
      { tipe: "MASUK", jumlah: periodMasuk._sum.jumlah || 0 },
      { tipe: "KELUAR", jumlah: periodKeluar._sum.jumlah || 0 },
    ],
    saldoAwal,
  );

  // Pemeriksaan integritas: periode berakhir hari ini atau setelahnya dan saldo akhir != medicine.stok
  const todayYmd = getTodayJakartaYmd();
  const isInconsistent = sampai >= todayYmd && summary.saldoAkhir !== stokTercatat;

  // 3. Filter kueri tabel kartu stok
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const tableWhere: any = {
    medicineId: params.medicineId,
    createdAt: { gte: startUtc, lt: endUtc },
  };
  if (tipeAktif !== "SEMUA") {
    tableWhere.tipe = tipeAktif as TipeStok;
  }
  if (alasanAktif !== "SEMUA") {
    tableWhere.alasan = alasanAktif as AlasanStok;
  }

  const [totalCount, movements] = await Promise.all([
    prisma.stockMovement.count({ where: tableWhere }),
    prisma.stockMovement.findMany({
      where: tableWhere,
      skip: (halaman - 1) * ukuran,
      take: ukuran,
      orderBy: [{ createdAt: "desc" }],
      select: {
        id: true,
        medicineId: true,
        tipe: true,
        alasan: true,
        jumlah: true,
        catatan: true,
        createdAt: true,
        batch: {
          select: {
            id: true,
            kedaluwarsa: true,
          },
        },
        recordMedicine: {
          select: {
            record: {
              select: {
                id: true,
                patientId: true,
                tanggal: true,
                jenis: true,
                patient: {
                  select: {
                    id: true,
                    nama: true,
                    rmSeq: true,
                  },
                },
              },
            },
          },
        },
      },
    }),
  ]);

  const paginasi = hitungPaginasi({
    total: totalCount,
    halaman,
    ukuran,
  });

  return {
    items: movements as KartuStokItem[],
    summary,
    paginasi,
    isInconsistent,
    stokTercatat,
    dari,
    sampai,
    tipeAktif,
    alasanAktif,
  };
}
