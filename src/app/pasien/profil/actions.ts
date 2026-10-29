"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requirePasien, requirePasienTertaut } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import {
  adalahGalatEmailSudahTerdaftar,
  PESAN_KONFIRMASI_GANTI_EMAIL,
  petaGalatAuthSupabase,
} from "@/lib/auth-galat";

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

const gantiEmailSchema = z.object({
  emailBaru: z
    .string()
    .trim()
    .min(1, "Email baru wajib diisi.")
    .email("Format email tidak valid.")
    .max(255, "Email terlalu panjang.")
    .transform((val) => val.toLowerCase()),
});

/**
 * Server Action: Mengajukan penggantian email akun portal pasien sendiri.
 * Menggunakan sesi pasien aktif dan mengembalikan pesan konfirmasi seragam
 * (anti-enumerasi: tidak membocorkan apakah email baru sudah terdaftar).
 */
export async function gantiEmailPasienAction(
  _prevState: ProfilActionState,
  formData: FormData,
): Promise<ProfilActionState> {
  const { user } = await requirePasien();

  const rawEmail = formData.get("emailBaru");
  const parsed = gantiEmailSchema.safeParse({
    emailBaru: typeof rawEmail === "string" ? rawEmail : "",
  });

  if (!parsed.success) {
    const flat = parsed.error.flatten();
    return {
      errors: flat.formErrors,
      fieldErrors: flat.fieldErrors,
    };
  }

  const emailSaatIni = (user.email ?? "").trim().toLowerCase();
  if (parsed.data.emailBaru === emailSaatIni) {
    return {
      fieldErrors: {
        emailBaru: ["Email baru harus berbeda dari email saat ini."],
      },
    };
  }

  let origin = "http://localhost:3000";
  try {
    const headerList = await headers();
    const host =
      headerList.get("x-forwarded-host") ||
      headerList.get("host") ||
      "localhost:3000";
    const proto = headerList.get("x-forwarded-proto") || "http";
    origin = `${proto}://${host}`;
  } catch {
    // Fallback untuk lingkungan pengujian tanpa konteks HTTP headers
  }

  const nextPath = encodeURIComponent("/pasien/profil?pesan=email_diperbarui");
  const emailRedirectTo = `${origin}/auth/callback?next=${nextPath}`;

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.updateUser(
      { email: parsed.data.emailBaru },
      { emailRedirectTo },
    );

    if (error) {
      if (adalahGalatEmailSudahTerdaftar(error)) {
        return {
          success: true,
          message: PESAN_KONFIRMASI_GANTI_EMAIL,
        };
      }
      return {
        errors: [petaGalatAuthSupabase(error)],
      };
    }

    return {
      success: true,
      message: PESAN_KONFIRMASI_GANTI_EMAIL,
    };
  } catch {
    return {
      errors: [
        "Terjadi kendala saat memproses permintaan ganti email. Silakan coba lagi.",
      ],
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

