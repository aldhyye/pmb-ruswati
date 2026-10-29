import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { petaGalatPrisma } from "@/lib/galat-prisma";
import { parseSearchRm } from "@/lib/nomor-rm";

export const KATA_KONFIRMASI_HAPUS_AKUN = "HAPUS";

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
    patients: { none: {} },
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
 * (Satu akun BOLEH ditautkan ke beberapa pasien/keluarga).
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

/**
 * Menghapus akun login portal pasien (Profile + auth.users) dalam satu transaksi Prisma
 * dan memutus tautan seluruh pasien pada akun tersebut (Patient.userId = null).
 * Data pasien dan seluruh rekam medis TIDAK PERNAH dihapus.
 * userId target selalu diturunkan dari patientId di server.
 */
export async function hapusAkunLoginPasien(
  patientId: string,
  adminUserId: string,
): Promise<{ success: boolean; jumlahPasienDilepas: number }> {
  try {
    return await prisma.$transaction(async (tx) => {
      const patient = await tx.patient.findUnique({
        where: { id: patientId },
        select: { id: true, userId: true },
      });
      if (!patient) {
        throw new Error("Data pasien tidak ditemukan.");
      }
      if (!patient.userId) {
        throw new Error("Pasien ini tidak memiliki akun login yang tertaut.");
      }

      const targetUserId = patient.userId;
      if (targetUserId === adminUserId) {
        throw new Error("Bidan tidak dapat menghapus akunnya sendiri.");
      }

      const profile = await tx.profile.findUnique({
        where: { id: targetUserId },
        select: { id: true, role: true },
      });
      if (!profile) {
        throw new Error("Akun login tidak ditemukan.");
      }
      if (profile.role !== "PASIEN") {
        throw new Error("Hanya akun dengan peran Pasien yang dapat dihapus.");
      }

      // 1. Putuskan tautan semua pasien yang tertaut ke akun ini
      const { count: jumlahPasienDilepas } = await tx.patient.updateMany({
        where: { userId: targetUserId },
        data: { userId: null },
      });

      // 2. Hapus Profile dari tabel public.profiles
      await tx.profile.delete({
        where: { id: targetUserId },
      });

      // 3. Hapus baris dari auth.users dengan raw SQL terparameter
      const deletedAuthRows = await tx.$executeRaw(
        Prisma.sql`DELETE FROM auth.users WHERE id = ${targetUserId}::uuid AND id <> ${adminUserId}::uuid`,
      );
      if (deletedAuthRows === 0) {
        throw new Error("Gagal menghapus akun autentikasi pengguna.");
      }

      return {
        success: true,
        jumlahPasienDilepas,
      };
    });
  } catch (error) {
    throw new Error(
      petaGalatPrisma(error, "Gagal menghapus akun login pasien."),
    );
  }
}
