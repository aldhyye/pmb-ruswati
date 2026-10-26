"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { requirePasien } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { patientSchema } from "@/lib/validation/patient";
import { parsePureUtcDate } from "@/lib/pregnancy";
import { petaGalatPrisma } from "@/lib/galat-prisma";

export interface TambahAnggotaActionState {
  success?: boolean;
  errors?: string[];
  fieldErrors?: Record<string, string[]>;
}

/**
 * Server Action: Tambah Anggota Keluarga ke Akun Pasien.
 * Batas maksimal 6 pasien per akun.
 * Pemeriksaan duplikat netral (nama + tanggal lahir).
 */
export async function tambahAnggotaKeluargaAction(
  _prevState: TambahAnggotaActionState,
  formData: FormData,
): Promise<TambahAnggotaActionState> {
  const { user } = await requirePasien();

  const rawData: Record<string, unknown> = {
    nama: formData.get("nama"),
    nik: formData.get("nik") || undefined,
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

  const { nama, nik, tanggalLahir, jenisKelamin, alamat, telepon, namaOrangTua } =
    parsed.data;
  const birthDate = parsePureUtcDate(tanggalLahir);

  try {
    const newPatient = await prisma.$transaction(async (tx) => {
      // 1. Batas maksimal 6 anggota keluarga per akun
      const totalKeluarga = await tx.patient.count({
        where: { userId: user.id },
      });

      if (totalKeluarga >= 6) {
        throw new Error("Batas maksimal 6 anggota keluarga telah tercapai.");
      }

      // 2. Deteksi duplikat (aktif maupun nonaktif) berbasis nama dan tgl lahir
      const duplicate = await tx.patient.findFirst({
        where: {
          nama: { equals: nama.trim(), mode: "insensitive" },
          tanggalLahir: birthDate,
        },
        select: { id: true },
      });

      if (duplicate) {
        throw new Error(
          "Data serupa sudah ada. Hubungi bidan untuk menautkan akun Anda.",
        );
      }

      // 3. Buat data pasien baru dan tautkan ke user.id
      return await tx.patient.create({
        data: {
          userId: user.id,
          nama: nama.trim(),
          nik: nik?.trim() || null,
          tanggalLahir: birthDate,
          jenisKelamin,
          alamat: alamat.trim(),
          telepon: telepon?.trim() || null,
          namaOrangTua: namaOrangTua?.trim() || null,
          aktif: true,
        },
      });
    });

    // Otomatis jadikan pasien baru sebagai pasien aktif
    const cookieStore = await cookies();
    cookieStore.set("pasien_aktif_id", newPatient.id, {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 30,
    });

    revalidatePath("/pasien/keluarga");
    revalidatePath("/pasien");
    revalidatePath("/pasien/janji");
    return { success: true };
  } catch (err: unknown) {
    const message =
      err instanceof Error
        ? err.message
        : petaGalatPrisma(err, "Gagal menambahkan anggota keluarga.");

    return {
      errors: [message],
    };
  }
}
