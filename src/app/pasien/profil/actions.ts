"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requirePasienTertaut } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import { petaGalatAuthSupabase } from "@/lib/auth-galat";

const phoneRegex = /^(\+62|62|0)8[1-9][0-9]{6,11}$/;

const updateKontakSchema = z.object({
  alamat: z
    .string()
    .trim()
    .min(3, "Alamat minimal 3 karakter.")
    .max(255, "Alamat maksimal 255 karakter."),
  telepon: z
    .string()
    .trim()
    .refine((val) => {
      if (!val) return true;
      return phoneRegex.test(val);
    }, "Format nomor telepon tidak valid (contoh: 081234567890).")
    .optional(),
});

export interface ProfilActionState {
  success?: boolean;
  message?: string;
  errors?: string[];
  fieldErrors?: Record<string, string[]>;
}

/**
 * Server Action: Perbarui alamat dan nomor telepon pasien sendiri.
 * patientId SELALU diturunkan dari requirePasienTertaut() (keamanan IDOR).
 */
export async function updateKontakPasienAction(
  _prevState: ProfilActionState,
  formData: FormData,
): Promise<ProfilActionState> {
  const { patient } = await requirePasienTertaut();

  const rawData = {
    alamat: formData.get("alamat"),
    telepon: formData.get("telepon") || undefined,
  };

  const parsed = updateKontakSchema.safeParse(rawData);
  if (!parsed.success) {
    const flat = parsed.error.flatten();
    return {
      errors: flat.formErrors,
      fieldErrors: flat.fieldErrors,
    };
  }

  try {
    await prisma.patient.update({
      where: { id: patient.id },
      data: {
        alamat: parsed.data.alamat,
        telepon: parsed.data.telepon?.trim() || null,
      },
    });

    revalidatePath("/pasien/profil");
    return {
      success: true,
      message: "Data kontak berhasil diperbarui.",
    };
  } catch {
    return {
      errors: ["Gagal memperbarui data kontak. Silakan coba lagi."],
    };
  }
}

const ubahPasswordSchema = z
  .object({
    passwordBaru: z.string().min(6, "Kata sandi baru minimal 6 karakter."),
    konfirmasiPassword: z.string().min(1, "Konfirmasi kata sandi wajib diisi."),
  })
  .refine((data) => data.passwordBaru === data.konfirmasiPassword, {
    message: "Konfirmasi kata sandi tidak cocok.",
    path: ["konfirmasiPassword"],
  });

/**
 * Server Action: Ubah kata sandi akun portal pasien via Supabase Auth.
 */
export async function ubahPasswordPasienAction(
  _prevState: ProfilActionState,
  formData: FormData,
): Promise<ProfilActionState> {
  await requirePasienTertaut();

  const rawData = {
    passwordBaru: formData.get("passwordBaru"),
    konfirmasiPassword: formData.get("konfirmasiPassword"),
  };

  const parsed = ubahPasswordSchema.safeParse(rawData);
  if (!parsed.success) {
    const flat = parsed.error.flatten();
    return {
      errors: flat.formErrors,
      fieldErrors: flat.fieldErrors,
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({
    password: parsed.data.passwordBaru,
  });

  if (error) {
    return {
      errors: [petaGalatAuthSupabase(error)],
    };
  }

  return {
    success: true,
    message: "Kata sandi berhasil diperbarui.",
  };
}

/**
 * Server Action: Keluar dari akun portal pasien.
 */
export async function keluarPasienAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/masuk");
}

