import { Prisma } from "@/generated/prisma/client";
import { adalahGalatKoneksiDb, PESAN_GALAT_KONEKSI_DB } from "./galat-db";

/**
 * Memetakan galat Prisma (khususnya P2002 Unique Constraint Violation & Galat Koneksi)
 * menjadi pesan berbahasa Indonesia yang jelas dan ramah pengguna.
 */
export function petaGalatPrisma(
  error: unknown,
  fallbackMessage = "Terjadi kesalahan pada sistem. Silakan coba lagi.",
): string {
  if (adalahGalatKoneksiDb(error)) {
    return PESAN_GALAT_KONEKSI_DB;
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      const target = error.meta?.target;
      const targetStr = Array.isArray(target)
        ? target.join(",")
        : typeof target === "string"
        ? target
        : "";

      if (targetStr.includes("nama")) {
        return "Obat dengan nama tersebut sudah terdaftar di sistem.";
      }
      if (targetStr.includes("rmSeq")) {
        return "Nomor rekam medis sudah digunakan oleh pasien lain.";
      }
      if (targetStr.includes("email")) {
        return "Alamat email sudah digunakan oleh akun lain.";
      }
      if (targetStr.includes("userId")) {
        return "Akun pengguna sudah terhubung dengan data pasien lain.";
      }
      return "Data yang dimasukkan sudah terdaftar dan tidak boleh duplikat.";
    }

    if (error.code === "P2025") {
      return "Data yang dituju tidak ditemukan atau telah dihapus.";
    }

    if (error.code === "P2003") {
      return "Operasi gagal karena data masih terhubung dengan catatan lain.";
    }
  }

  if (error instanceof Error) {
    return error.message;
  }

  return fallbackMessage;
}
