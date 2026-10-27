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
      const existingPatient = await tx.patient.findFirst({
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

/**
 * Server Action: Mengganti pasien aktif dalam akun keluarga.
 * Menyimpan ID pasien di cookie httpOnly 'pasien_aktif_id'.
 * Menjamin keamanan kepemilikan akun & status aktif di server.
 */
export async function gantiPasienAktifAction(formData: FormData) {
  const { user } = await requirePasien();
  const patientId = formData.get("patientId") as string;
  const currentPath = (formData.get("currentPath") as string) || "/pasien";

  if (!patientId) return;

  const patient = await prisma.patient.findFirst({
    where: {
      id: patientId,
      userId: user.id,
      aktif: true,
    },
    select: { id: true },
  });

  if (!patient) return;

  const { cookies } = await import("next/headers");
  const cookieStore = await cookies();
  cookieStore.set("pasien_aktif_id", patient.id, {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 30, // 30 hari
  });

  revalidatePath("/", "layout");
  revalidatePath("/pasien");
  revalidatePath("/pasien/janji");
  revalidatePath("/pasien/riwayat");
  revalidatePath("/pasien/profil");
  revalidatePath("/pasien/keluarga");

  // Reset ID detail jika berpindah saat berada di subhalaman detail
  let targetPath = currentPath;
  if (currentPath.startsWith("/pasien/riwayat/")) {
    targetPath = "/pasien/riwayat";
  } else if (currentPath.startsWith("/pasien/janji/")) {
    targetPath = "/pasien/janji";
  }

  const { redirect } = await import("next/navigation");
  redirect(targetPath);
}

