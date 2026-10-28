"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { daftarSchema } from "@/lib/validation/auth";
import {
  adalahGalatEmailSudahTerdaftar,
  PESAN_GALAT_AUTH,
  PESAN_KONFIRMASI_DAFTAR,
  petaGalatAuthSupabase,
} from "@/lib/auth-galat";

export type ActionState = {
  success?: boolean;
  message?: string;
  errors?: string[];
  fieldErrors?: Record<string, string[]>;
};

export async function daftarAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const raw = {
    nama: formData.get("nama"),
    email: formData.get("email"),
    password: formData.get("password"),
  };

  // Validasi Zod di sisi server
  const parsed = daftarSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string[]> = {};
    for (const [key, msgs] of Object.entries(
      parsed.error.flatten().fieldErrors,
    )) {
      fieldErrors[key] = msgs as string[];
    }
    return { fieldErrors };
  }

  const rawCaptcha = formData.get("captchaToken");
  const captchaToken =
    typeof rawCaptcha === "string" && rawCaptcha.trim() !== ""
      ? rawCaptcha.trim()
      : undefined;

  if (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() && !captchaToken) {
    return { errors: [PESAN_GALAT_AUTH.CAPTCHA_GAGAL] };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: {
        // nama disimpan di user_metadata; pemicu DB akan membuat profil PASIEN
        nama: parsed.data.nama,
      },
      ...(captchaToken ? { captchaToken } : {}),
    },
  });

  if (error) {
    // Jangan bocorkan keberadaan akun bila email sudah terdaftar
    if (adalahGalatEmailSudahTerdaftar(error)) {
      return {
        success: true,
        message: PESAN_KONFIRMASI_DAFTAR,
      };
    }
    return {
      errors: [petaGalatAuthSupabase(error)],
    };
  }

  // Bila konfirmasi email aktif di Supabase (session === null), tampilkan pesan konfirmasi yang seragam
  if (data && "session" in data && data.session === null) {
    return {
      success: true,
      message: PESAN_KONFIRMASI_DAFTAR,
    };
  }

  // Pendaftaran berhasil dengan sesi langsung – arahkan ke /pasien (peran PASIEN otomatis dari pemicu DB)
  redirect("/pasien");
}
