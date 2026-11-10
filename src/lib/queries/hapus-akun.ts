import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { petaGalatPrisma } from "@/lib/galat-prisma";

export const KATA_KONFIRMASI_HAPUS_AKUN = "HAPUS";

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

      // 4. Panggil Supabase Admin API jika service role key tersedia di server
      await hapusAuthUserSupabaseAdmin(targetUserId);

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

/**
 * Menghapus akun login PASIEN yang BELUM TERTAUT ke data pasien mana pun.
 * Hanya boleh dilakukan oleh peran BIDAN.
 * Menghapus dari Supabase Auth dan baris Profile di database.
 */
export async function hapusAkunBelumTertaut(
  targetProfileId: string,
  adminUserId: string,
): Promise<{ success: boolean; emailDihapus: string }> {
  if (!targetProfileId || typeof targetProfileId !== "string") {
    throw new Error("ID akun pengguna tidak valid.");
  }

  if (targetProfileId === adminUserId) {
    throw new Error("Bidan tidak dapat menghapus akunnya sendiri.");
  }

  try {
    return await prisma.$transaction(async (tx) => {
      const profile = await tx.profile.findUnique({
        where: { id: targetProfileId },
        select: {
          id: true,
          email: true,
          role: true,
          patients: { select: { id: true } },
        },
      });

      if (!profile) {
        throw new Error("Akun pengguna tidak ditemukan.");
      }

      if (profile.role !== "PASIEN") {
        throw new Error("Hanya akun dengan peran Pasien yang dapat dihapus.");
      }

      // Pemeriksaan ketat: tolak jika akun sudah tertaut ke pasien mana pun
      if (profile.patients.length > 0) {
        throw new Error(
          "Akun ini sudah ditautkan ke data pasien. Tidak dapat dihapus dari daftar akun belum tertaut.",
        );
      }

      const patientCount = await tx.patient.count({
        where: { userId: targetProfileId },
      });
      if (patientCount > 0) {
        throw new Error(
          "Akun ini sudah ditautkan ke data pasien. Tidak dapat dihapus dari daftar akun belum tertaut.",
        );
      }

      // 1. Hapus Profile dari tabel public.profiles
      await tx.profile.delete({
        where: { id: targetProfileId },
      });

      // 2. Hapus baris dari auth.users dengan raw SQL terparameter
      const deletedAuthRows = await tx.$executeRaw(
        Prisma.sql`DELETE FROM auth.users WHERE id = ${targetProfileId}::uuid AND id <> ${adminUserId}::uuid`,
      );
      if (deletedAuthRows === 0) {
        throw new Error("Gagal menghapus akun autentikasi pengguna.");
      }

      // 3. Panggil Supabase Admin API jika service role key tersedia di server
      await hapusAuthUserSupabaseAdmin(targetProfileId);

      return {
        success: true,
        emailDihapus: profile.email,
      };
    });
  } catch (error) {
    throw new Error(
      petaGalatPrisma(error, "Gagal menghapus akun belum tertaut."),
    );
  }
}

/**
 * Helper internal untuk memanggil Supabase Admin API jika service role key dikonfigurasi di server.
 */
async function hapusAuthUserSupabaseAdmin(userId: string) {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const projectUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!serviceKey || !projectUrl) return;

  try {
    const { createClient } = await import("@supabase/supabase-js");
    const supabaseAdmin = createClient(projectUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    await supabaseAdmin.auth.admin.deleteUser(userId);
  } catch {
    // Diabaikan bila sudah dihapus oleh raw SQL atau kunci tidak aktif
  }
}

