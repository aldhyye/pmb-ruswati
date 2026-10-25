import { prisma } from "@/lib/prisma";
import { petaGalatPrisma } from "@/lib/galat-prisma";
import { parseSearchRm } from "@/lib/nomor-rm";

export interface AkunBelumTertautItem {
  id: string;
  email: string;
  createdAt: Date;
}

export interface AkunBelumTertautResult {
  items: AkunBelumTertautItem[];
  total: number;
  page: number;
  totalPages: number;
}

export interface PasienTautkanItem {
  id: string;
  nama: string;
  rmSeq: number;
  tanggalLahir: Date;
  telepon: string | null;
}

/**
 * Menghitung jumlah akun profil berstatus PASIEN yang belum tertaut ke data pasien mana pun.
 */
export async function hitungAkunBelumTertaut(): Promise<number> {
  return prisma.profile.count({
    where: {
      role: "PASIEN",
      patient: null,
    },
  });
}

/**
 * Mengambil daftar akun profil PASIEN yang belum tertaut, diurutkan terbaru dulu.
 * Paginasi 10 baris per halaman.
 */
export async function getAkunBelumTertaut(options?: {
  page?: number;
  limit?: number;
}): Promise<AkunBelumTertautResult> {
  const page = Math.max(1, options?.page || 1);
  const limit = Math.max(1, options?.limit || 10);
  const skip = (page - 1) * limit;

  const where = {
    role: "PASIEN" as const,
    patient: null,
  };

  const [total, items] = await Promise.all([
    prisma.profile.count({ where }),
    prisma.profile.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
      select: {
        id: true,
        email: true,
        createdAt: true,
      },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return {
    items,
    total,
    page,
    totalPages,
  };
}

/**
 * Mencari akun PASIEN yang belum tertaut berdasarkan email (minimal 3 karakter, maksimal 10 hasil).
 */
export async function cariAkunBelumTertaut(
  query: string,
): Promise<AkunBelumTertautItem[]> {
  const q = query.trim();
  if (q.length < 3) {
    return [];
  }

  return prisma.profile.findMany({
    where: {
      role: "PASIEN",
      patient: null,
      email: {
        contains: q,
        mode: "insensitive",
      },
    },
    orderBy: { createdAt: "desc" },
    take: 10,
    select: {
      id: true,
      email: true,
      createdAt: true,
    },
  });
}

/**
 * Mencari pasien yang belum memiliki akun (userId kosong) berdasarkan nama atau No. RM.
 * Maksimal 10 hasil.
 */
export async function cariPasienBelumTertaut(
  query: string,
): Promise<PasienTautkanItem[]> {
  const q = query.trim();
  if (!q) return [];

  const rmSeqNum = parseSearchRm(q);

  return prisma.patient.findMany({
    where: {
      aktif: true,
      userId: null,
      ...(rmSeqNum
        ? {
            OR: [
              { rmSeq: rmSeqNum },
              { nama: { contains: q, mode: "insensitive" } },
            ],
          }
        : {
            nama: { contains: q, mode: "insensitive" },
          }),
    },
    orderBy: { nama: "asc" },
    take: 10,
    select: {
      id: true,
      nama: true,
      rmSeq: true,
      tanggalLahir: true,
      telepon: true,
    },
  });
}

/**
 * Menautkan akun pengguna (Profile) ke data pasien (Patient) dalam satu transaksi database.
 * Memastikan:
 * - Profile berstatus PASIEN
 * - Profile belum tertaut ke pasien lain
 * - Patient belum memiliki akun tertaut
 */
export async function tautkanAkunKePasien(
  patientId: string,
  profileId: string,
): Promise<{ success: boolean; message?: string }> {
  try {
    return await prisma.$transaction(async (tx) => {
      // 1. Verifikasi profil
      const profile = await tx.profile.findUnique({
        where: { id: profileId },
        include: { patient: { select: { id: true } } },
      });

      if (!profile) {
        throw new Error("Akun pengguna tidak ditemukan.");
      }

      if (profile.role !== "PASIEN") {
        throw new Error("Hanya akun dengan peran Pasien yang dapat ditautkan.");
      }

      if (profile.patient) {
        throw new Error("Akun ini sudah ditautkan ke pasien lain.");
      }

      // 2. Verifikasi pasien
      const patient = await tx.patient.findUnique({
        where: { id: patientId },
        select: { id: true, userId: true },
      });

      if (!patient) {
        throw new Error("Data pasien tidak ditemukan.");
      }

      if (patient.userId) {
        throw new Error("Pasien ini sudah ditautkan ke akun lain.");
      }

      // 3. Tautkan
      await tx.patient.update({
        where: { id: patientId },
        data: { userId: profileId },
      });

      return { success: true };
    });
  } catch (error) {
    const errorMsg = petaGalatPrisma(error, "Gagal menautkan akun.");
    throw new Error(errorMsg);
  }
}

/**
 * Melepaskan tautan akun dari pasien.
 */
export async function lepasTautanAkunPasien(
  patientId: string,
): Promise<{ success: boolean }> {
  try {
    const patient = await prisma.patient.findUnique({
      where: { id: patientId },
      select: { id: true, userId: true },
    });

    if (!patient) {
      throw new Error("Data pasien tidak ditemukan.");
    }

    if (!patient.userId) {
      return { success: true };
    }

    await prisma.patient.update({
      where: { id: patientId },
      data: { userId: null },
    });

    return { success: true };
  } catch (error) {
    const errorMsg = petaGalatPrisma(error, "Gagal melepaskan tautan akun.");
    throw new Error(errorMsg);
  }
}
