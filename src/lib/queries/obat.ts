import { UKURAN_HALAMAN_BARIS } from "@/lib/paginasi";
import { prisma } from "@/lib/prisma";
import {
  hitungStokTersedia,
  hitungStokKedaluwarsa,
  kedaluwarsaTerdekat,
  statusStok,
  statusKedaluwarsa,
  type StatusStok,
  type StatusKedaluwarsa,
} from "@/lib/stok";

export type ObatFilterType = "semua" | "menipis" | "hampir" | "kedaluwarsa";

export interface MedicineListItem {
  id: string;
  nama: string;
  satuan: string;
  batasMinimum: number;
  stokFisik: number;
  stokTersedia: number;
  stokKedaluwarsa: number;
  terdekat: Date | null;
  statusStok: StatusStok;
  statusKedaluwarsa: StatusKedaluwarsa;
  prioritasMasalah: number;
}

export interface MedicinesListResult {
  items: MedicineListItem[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
}

/**
 * Menghitung tingkat urgensi masalah obat (angka lebih rendah = tampil lebih atas).
 * 1: Habis
 * 2: Menipis
 * 3: Hampir kedaluwarsa
 * 4: Ada batch kedaluwarsa
 * 5: Aman
 */
function hitungPrioritas(item: {
  stokTersedia: number;
  batasMinimum: number;
  statusStok: StatusStok;
  statusKedaluwarsa: StatusKedaluwarsa;
  stokKedaluwarsa: number;
}): number {
  if (item.stokTersedia <= 0) return 1;
  if (item.statusStok === "menipis") return 2;
  if (item.statusKedaluwarsa === "hampir") return 3;
  if (item.stokKedaluwarsa > 0) return 4;
  return 5;
}

export async function getMedicinesList(options: {
  q?: string;
  filter?: ObatFilterType;
  page?: number;
  perPage?: number;
}): Promise<MedicinesListResult> {
  const { q = "", filter = "semua", page = 1, perPage = UKURAN_HALAMAN_BARIS } = options;

  const whereClause: {
    aktif: boolean;
    nama?: { contains: string; mode: "insensitive" };
  } = { aktif: true };

  const trimmedQ = q.trim();
  if (trimmedQ) {
    whereClause.nama = { contains: trimmedQ, mode: "insensitive" };
  }

  const rawMedicines = await prisma.medicine.findMany({
    where: whereClause,
    include: {
      batches: {
        where: { jumlahSisa: { gt: 0 } },
        select: {
          id: true,
          kedaluwarsa: true,
          jumlahSisa: true,
        },
      },
    },
    orderBy: { nama: "asc" },
  });

  // Proses kalkulasi stok tiap obat
  const processedItems: MedicineListItem[] = rawMedicines.map((med) => {
    const stokTersedia = hitungStokTersedia(med.batches);
    const stokKedaluwarsa = hitungStokKedaluwarsa(med.batches);
    const terdekat = kedaluwarsaTerdekat(med.batches);
    const sStok = statusStok(stokTersedia, med.batasMinimum);
    const sExp = statusKedaluwarsa(terdekat);

    const prioritas = hitungPrioritas({
      stokTersedia,
      batasMinimum: med.batasMinimum,
      statusStok: sStok,
      statusKedaluwarsa: sExp,
      stokKedaluwarsa,
    });

    return {
      id: med.id,
      nama: med.nama,
      satuan: med.satuan,
      batasMinimum: med.batasMinimum,
      stokFisik: med.stok,
      stokTersedia,
      stokKedaluwarsa,
      terdekat,
      statusStok: sStok,
      statusKedaluwarsa: sExp,
      prioritasMasalah: prioritas,
    };
  });

  // Filter berdasarkan chip
  const filtered = processedItems.filter((item) => {
    if (filter === "menipis") {
      return item.stokTersedia <= item.batasMinimum;
    }
    if (filter === "hampir") {
      return item.statusKedaluwarsa === "hampir";
    }
    if (filter === "kedaluwarsa") {
      return item.stokKedaluwarsa > 0;
    }
    return true;
  });

  // Urutkan item bermasalah di atas, lalu abjad nama
  filtered.sort((a, b) => {
    if (a.prioritasMasalah !== b.prioritasMasalah) {
      return a.prioritasMasalah - b.prioritasMasalah;
    }
    return a.nama.localeCompare(b.nama, "id");
  });

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const offset = (currentPage - 1) * perPage;
  const paginated = filtered.slice(offset, offset + perPage);

  return {
    items: paginated,
    total,
    page: currentPage,
    perPage,
    totalPages,
  };
}

export async function getMedicineDetail(id: string) {
  return prisma.medicine.findUnique({
    where: { id },
    include: {
      batches: {
        orderBy: [{ kedaluwarsa: "asc" }, { createdAt: "desc" }],
      },
      movements: {
        include: {
          recordMedicine: {
            include: {
              record: {
                select: {
                  id: true,
                  patientId: true,
                  tanggal: true,
                  jenis: true,
                  patient: {
                    select: { id: true, nama: true, rmSeq: true },
                  },
                },
              },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });
}

export async function getMedicineStockSummary() {
  const medicines = await prisma.medicine.findMany({
    where: { aktif: true },
    include: {
      batches: {
        where: { jumlahSisa: { gt: 0 } },
        select: { id: true, kedaluwarsa: true, jumlahSisa: true },
      },
    },
  });

  let totalMenipis = 0;
  let totalHampir = 0;
  let totalKedaluwarsa = 0;

  for (const med of medicines) {
    const tersedia = hitungStokTersedia(med.batches);
    const kedaluwarsa = hitungStokKedaluwarsa(med.batches);
    const terdekat = kedaluwarsaTerdekat(med.batches);

    if (tersedia <= med.batasMinimum) {
      totalMenipis += 1;
    }
    if (statusKedaluwarsa(terdekat) === "hampir") {
      totalHampir += 1;
    }
    if (kedaluwarsa > 0) {
      totalKedaluwarsa += 1;
    }
  }

  return {
    totalObat: medicines.length,
    totalMenipis,
    totalHampir,
    totalKedaluwarsa,
    totalPeringatan: totalMenipis + totalHampir + totalKedaluwarsa,
  };
}

export async function getActiveMedicinesForPrescription() {
  const meds = await prisma.medicine.findMany({
    where: { aktif: true },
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
    return {
      id: m.id,
      nama: m.nama,
      satuan: m.satuan,
      stokTersedia,
    };
  });
}
