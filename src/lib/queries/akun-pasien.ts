import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { petaGalatPrisma } from "@/lib/galat-prisma";
import { parseSearchRm } from "@/lib/nomor-rm";

export {
  KATA_KONFIRMASI_HAPUS_AKUN,
  hapusAkunLoginPasien,
  hapusAkunBelumTertaut,
} from "./hapus-akun";

export interface AkunBelumTertautItem {
  id: string;
  email: string;
  createdAt: Date;
  emailTerverifikasi?: boolean;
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
 * Mengambil daftar akun profil PASIEN yang belum tertaut, diurutkan terbaru dulu.
 * Mendukung pencarian berdasarkan email dan paginasi (bawaan 10 baris per halaman).
 */
export async function getAkunBelumTertaut(options?: {
  page?: number;
  limit?: number;
  q?: string;
}): Promise<AkunBelumTertautResult> {
  const page = Math.max(1, options?.page || 1);
  const limit = Math.max(1, options?.limit || 10);
  const skip = (page - 1) * limit;
  const q = options?.q?.trim();

  const where: Prisma.ProfileWhereInput = {
    role: "PASIEN",
    patients: { none: {} },
    ...(q
      ? {
          email: {
            contains: q,
            mode: "insensitive",
          },
        }
      : {}),
  };

  const [total, profiles] = await Promise.all([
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

  const emailConfirmedMap = new Map<string, boolean>();
  if (profiles.length > 0) {
    try {
      const ids = profiles.map((p) => p.id);
      const authUsers = await prisma.$queryRaw<
        Array<{ id: string; email_confirmed_at: Date | null }>
      >(
        Prisma.sql`SELECT id, email_confirmed_at FROM auth.users WHERE id = ANY(${ids}::uuid[])`,
      );
      for (const u of authUsers) {
        emailConfirmedMap.set(u.id, Boolean(u.email_confirmed_at));
      }
    } catch {
      // Fallback aman untuk mock/lingkungan uji
    }
  }

  const items: AkunBelumTertautItem[] = profiles.map((p) => ({
    id: p.id,
    email: p.email,
    createdAt: p.createdAt,
    emailTerverifikasi: emailConfirmedMap.get(p.id) ?? false,
  }));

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
      patients: { none: {} },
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
        ? { OR: [{ rmSeq: rmSeqNum }, { nama: { contains: q, mode: "insensitive" } }] }
        : { nama: { contains: q, mode: "insensitive" } }),
    },
    orderBy: { nama: "asc" },
    take: 10,
    select: { id: true, nama: true, rmSeq: true, tanggalLahir: true, telepon: true },
  });
}

/**
 * Menautkan akun pengguna (Profile) ke data pasien (Patient) dalam satu transaksi database.
 */
export async function tautkanAkunKePasien(
  patientId: string,
  profileId: string,
): Promise<{ success: boolean; message?: string }> {
  try {
    return await prisma.$transaction(async (tx) => {
      const profile = await tx.profile.findUnique({
        where: { id: profileId },
        select: { id: true, role: true },
      });
      if (!profile) throw new Error("Akun pengguna tidak ditemukan.");
      if (profile.role !== "PASIEN") {
        throw new Error("Hanya akun dengan peran Pasien yang dapat ditautkan.");
      }

      const patient = await tx.patient.findUnique({
        where: { id: patientId },
        select: { id: true, userId: true },
      });
      if (!patient) throw new Error("Data pasien tidak ditemukan.");
      if (patient.userId) throw new Error("Pasien ini sudah ditautkan ke akun lain.");

      await tx.patient.update({
        where: { id: patientId },
        data: { userId: profileId },
      });
      return { success: true };
    });
  } catch (error) {
    throw new Error(petaGalatPrisma(error, "Gagal menautkan akun."));
  }
}

/**
 * Melepaskan tautan akun dari pasien yang dipilih.
 */
export async function lepasTautanAkunPasien(
  patientId: string,
): Promise<{ success: boolean }> {
  try {
    const patient = await prisma.patient.findUnique({
      where: { id: patientId },
      select: { id: true, userId: true },
    });
    if (!patient) throw new Error("Data pasien tidak ditemukan.");
    if (!patient.userId) return { success: true };

    await prisma.patient.update({
      where: { id: patientId },
      data: { userId: null },
    });
    return { success: true };
  } catch (error) {
    throw new Error(petaGalatPrisma(error, "Gagal melepaskan tautan akun."));
  }
}

export interface PasienTertautItem {
  id: string;
  nama: string;
  rmSeq: number;
}

/**
 * Mengambil daftar pasien yang sudah tertaut pada satu akun pengguna.
 */
export async function getPasienTertautAkun(
  profileId: string,
): Promise<PasienTertautItem[]> {
  return prisma.patient.findMany({
    where: { userId: profileId },
    select: {
      id: true,
      nama: true,
      rmSeq: true,
    },
    orderBy: { nama: "asc" },
  });
}
