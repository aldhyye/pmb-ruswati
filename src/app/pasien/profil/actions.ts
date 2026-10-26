"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requirePasienTertaut } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";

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

/**
 * Server Action: Keluar dari akun portal pasien.
 */
export async function keluarPasienAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/masuk");
}
