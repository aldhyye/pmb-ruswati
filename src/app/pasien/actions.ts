"use server";

import { revalidatePath } from "next/cache";
import { requirePasien } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { patientSchema } from "@/lib/validation/patient";
import { parsePureUtcDate } from "@/lib/pregnancy";
import { petaGalatPrisma } from "@/lib/galat-prisma";

export interface OnboardingActionState {
  success?: boolean;
  errors?: string[];
  fieldErrors?: Record<string, string[]>;
}

/**
 * Server Action: Pendaftaran Pasien Baru Mandiri dari Portal Pasien.
 * Dijalankan dalam SATU transaksi database.
 * Mencegah kebocoran data jika ada data serupa (netral tanpa menyebut data siapa).
 */
export async function buatPasienBaruAction(
  _prevState: OnboardingActionState,
  formData: FormData,
): Promise<OnboardingActionState> {
  const { user } = await requirePasien();

  const rawData: Record<string, unknown> = {
    nama: formData.get("nama"),
    tanggalLahir: formData.get("tanggalLahir"),
    jenisKelamin: formData.get("jenisKelamin"),
    alamat: formData.get("alamat"),
    telepon: formData.get("telepon") || undefined,
    namaOrangTua: formData.get("namaOrangTua") || undefined,
  };

  const parsed = patientSchema.safeParse(rawData);
  if (!parsed.success) {
    const flat = parsed.error.flatten();
    return {
      errors: flat.formErrors,
      fieldErrors: flat.fieldErrors,
    };
  }

  const { nama, tanggalLahir, jenisKelamin, alamat, telepon, namaOrangTua } = parsed.data;
  const birthDate = parsePureUtcDate(tanggalLahir);

  try {
    await prisma.$transaction(async (tx) => {
      // 1. Satu akun hanya boleh membuat satu data pasien
      const existingPatient = await tx.patient.findUnique({
        where: { userId: user.id },
        select: { id: true },
      });

      if (existingPatient) {
        throw new Error("Akun Anda sudah terhubung dengan data pasien.");
      }

      // 2. Deteksi duplikat (aktif maupun nonaktif) dengan nama dan tanggal lahir yang sama
      const duplicate = await tx.patient.findFirst({
        where: {
          nama: { equals: nama.trim(), mode: "insensitive" },
          tanggalLahir: birthDate,
        },
        select: { id: true },
      });

      if (duplicate) {
        // Jangan menyebut data siapa, tampilkan pesan netral
        throw new Error("Data serupa sudah ada. Hubungi bidan untuk menautkan akun Anda.");
      }

      // 3. Buat data pasien baru dan tautkan ke user.id
      await tx.patient.create({
        data: {
          userId: user.id,
          nama: nama.trim(),
          tanggalLahir: birthDate,
          jenisKelamin,
          alamat: alamat.trim(),
          telepon: telepon?.trim() || null,
          namaOrangTua: namaOrangTua?.trim() || null,
          aktif: true,
        },
      });
    });

    revalidatePath("/pasien");
    return { success: true };
  } catch (err: unknown) {
    const message =
      err instanceof Error
        ? err.message
        : petaGalatPrisma(err, "Gagal membuat data pasien. Silakan coba lagi.");

    return {
      errors: [message],
    };
  }
}
