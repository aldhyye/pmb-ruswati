import { prisma } from "@/lib/prisma";
import { hitungPaginasi, parseHalaman, parseUkuran, UKURAN_HALAMAN_KARTU, type PaginasiResult } from "@/lib/paginasi";
import { batasHariWib, parsePeriode, presetPeriode } from "@/lib/periode";
import { formatTanggalIndo, formatJamWib } from "@/lib/format";
import { formatAlasanStok } from "@/lib/alasan-stok";
import type { TipeStok, AlasanStok } from "@/generated/prisma/client";
import type { KartuStokCsvRow } from "@/lib/csv";

export interface GlobalPergerakanItem {
  id: string;
  medicineId: string;
  tipe: TipeStok;
  alasan: AlasanStok;
  jumlah: number;
  catatan: string | null;
  createdAt: Date;
  medicine: {
    id: string;
    nama: string;
    satuan: string;
  };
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

export interface GetGlobalPergerakanParams {
  dari?: string | null;
  sampai?: string | null;
  q?: string | null;
  tipe?: string | null;
  alasan?: string | null;
  halaman?: string | number | null;
  ukuran?: string | number | null;
}

export interface GetGlobalPergerakanResult {
  items: GlobalPergerakanItem[];
  paginasi: PaginasiResult;
  dari: string;
  sampai: string;
  q: string;
  tipeAktif: string;
  alasanAktif: string;
}

/**
 * Mengambil riwayat pergerakan seluruh obat secara global dengan filter dan paginasi.
 */
export async function getGlobalPergerakanStok(
  params: GetGlobalPergerakanParams,
): Promise<GetGlobalPergerakanResult> {
  const defaultRange = presetPeriode("30-hari");
  const parsedRange = parsePeriode({
    dari: params.dari || defaultRange.dari,
    sampai: params.sampai || defaultRange.sampai,
  });

  const dari = parsedRange.dari ?? defaultRange.dari;
  const sampai = parsedRange.sampai ?? defaultRange.sampai;
  const halaman = parseHalaman(params.halaman);
  const ukuran = parseUkuran(params.ukuran, UKURAN_HALAMAN_KARTU);
  const q = (params.q ?? "").trim();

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

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const where: any = {
    createdAt: { gte: startUtc, lt: endUtc },
  };

  if (q) {
    where.medicine = {
      nama: { contains: q, mode: "insensitive" },
    };
  }

  if (tipeAktif !== "SEMUA") {
    where.tipe = tipeAktif as TipeStok;
  }
  if (alasanAktif !== "SEMUA") {
    where.alasan = alasanAktif as AlasanStok;
  }

  const [total, items] = await Promise.all([
    prisma.stockMovement.count({ where }),
    prisma.stockMovement.findMany({
      where,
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
        medicine: {
          select: {
            id: true,
            nama: true,
            satuan: true,
          },
        },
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

  const paginasi = hitungPaginasi({ total, halaman, ukuran });

  return {
    items: items as GlobalPergerakanItem[],
    paginasi,
    dari,
    sampai,
    q,
    tipeAktif,
    alasanAktif,
  };
}

/**
 * Mengambil data mutasi stok untuk ekspor CSV (maksimal 10.000 baris).
 */
export async function getExportPergerakanStok(params: {
  medicineId?: string | null;
  dari?: string | null;
  sampai?: string | null;
  q?: string | null;
  tipe?: string | null;
  alasan?: string | null;
}): Promise<KartuStokCsvRow[]> {
  const defaultRange = presetPeriode("30-hari");
  const parsedRange = parsePeriode({
    dari: params.dari || defaultRange.dari,
    sampai: params.sampai || defaultRange.sampai,
  });

  const dari = parsedRange.dari ?? defaultRange.dari;
  const sampai = parsedRange.sampai ?? defaultRange.sampai;
  const { gte: startUtc, lt: endUtc } = batasHariWib(dari, sampai);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const where: any = {
    createdAt: { gte: startUtc, lt: endUtc },
  };

  if (params.medicineId) {
    where.medicineId = params.medicineId;
  } else if (params.q && params.q.trim()) {
    where.medicine = {
      nama: { contains: params.q.trim(), mode: "insensitive" },
    };
  }

  if (params.tipe && (params.tipe === "MASUK" || params.tipe === "KELUAR")) {
    where.tipe = params.tipe as TipeStok;
  }
  if (params.alasan && params.alasan !== "SEMUA") {
    where.alasan = params.alasan as AlasanStok;
  }

  const movements = await prisma.stockMovement.findMany({
    where,
    take: 10000,
    orderBy: [{ createdAt: "desc" }],
    select: {
      tipe: true,
      alasan: true,
      jumlah: true,
      catatan: true,
      createdAt: true,
      medicine: { select: { nama: true } },
      batch: { select: { kedaluwarsa: true } },
    },
  });

  return movements.map((m) => ({
    tanggalWib: formatTanggalIndo(m.createdAt),
    jamWib: formatJamWib(m.createdAt),
    obat: m.medicine.nama,
    kedaluwarsaBatch: m.batch?.kedaluwarsa ? formatTanggalIndo(m.batch.kedaluwarsa) : "-",
    tipe: m.tipe,
    alasan: formatAlasanStok(m.alasan),
    jumlah: m.jumlah,
    catatan: m.catatan || "-",
  }));
}
