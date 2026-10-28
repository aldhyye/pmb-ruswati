"use server";

import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { lupaSandiSchema } from "@/lib/validation/auth";
import {
  adalahGalatCaptcha,
  adalahGalatRateLimit,
  PESAN_GALAT_AUTH,
  petaGalatAuthSupabase,
} from "@/lib/auth-galat";

export interface LupaSandiActionState {
  success?: boolean;
  message?: string;
  errors?: string[];
  fieldErrors?: Record<string, string[]>;
}

export async function kirimResetPasswordAction(
  _prevState: LupaSandiActionState,
  formData: FormData,
): Promise<LupaSandiActionState> {
  const rawEmail = formData.get("email");
  const parsed = lupaSandiSchema.safeParse({ email: rawEmail });

  if (!parsed.success) {
    const flat = parsed.error.flatten();
    return {
      errors: flat.formErrors,
      fieldErrors: flat.fieldErrors,
    };
  }

  const rawCaptcha = formData.get("captchaToken");
  const captchaToken =
    typeof rawCaptcha === "string" && rawCaptcha.trim() !== ""
      ? rawCaptcha.trim()
      : undefined;

  if (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() && !captchaToken) {
    return { errors: [PESAN_GALAT_AUTH.CAPTCHA_GAGAL] };
  }

  const { email } = parsed.data;
  const headerList = await headers();
  const host =
    headerList.get("x-forwarded-host") ||
    headerList.get("host") ||
    "localhost:3000";
  const proto = headerList.get("x-forwarded-proto") || "http";
  const origin = `${proto}://${host}`;

  const redirectTo = `${origin}/auth/callback?next=/atur-ulang-sandi`;

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo,
      ...(captchaToken ? { captchaToken } : {}),
    });

    if (error) {
      if (adalahGalatCaptcha(error) || adalahGalatRateLimit(error)) {
        return {
          errors: [petaGalatAuthSupabase(error)],
        };
      }
      // Error lain (mis. email tidak ditemukan) sengaja diabaikan untuk mengembalikan pesan netral
    }

    return {
      success: true,
      message:
        "Jika email terdaftar, tautan telah dikirim ke alamat email Anda. Periksa kotak masuk atau spam.",
    };
  } catch {
    return {
      errors: [PESAN_GALAT_AUTH.UMUM],
    };
  }
}
