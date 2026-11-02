"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { masukSchema } from "@/lib/validation/auth";
import { PESAN_GALAT_AUTH, petaGalatAuthSupabase } from "@/lib/auth-galat";

export type ActionState = {
  errors?: string[];
  fieldErrors?: Record<string, string[]>;
};

export async function masukAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const raw = {
    email: formData.get("email"),
    password: formData.get("password"),
  };

  // Validasi Zod di sisi server
  const parsed = masukSchema.safeParse(raw);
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
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
    ...(captchaToken ? { options: { captchaToken } } : {}),
  });

  if (error) {
    return {
      errors: [petaGalatAuthSupabase(error)],
    };
  }

  // Gunakan user dari hasil autentikasi server signInWithPassword (fallback ke getUser bila tidak disertakan mock)
  const user =
    data?.user ?? (await supabase.auth.getUser()).data.user;

  if (!user) {
    return { errors: [PESAN_GALAT_AUTH.UMUM] };
  }

  // Ambil peran dari database – jangan percaya klaim klien
  const profile = await prisma.profile.findUnique({
    where: { id: user.id },
    select: { role: true },
  });

  if (!profile) {
    await supabase.auth.signOut();
    return {
      errors: [
        "Akun Anda tidak ditemukan atau telah dihapus. Hubungi bidan untuk bantuan.",
      ],
    };
  }

  const tujuan = profile.role === "BIDAN" ? "/bidan" : "/pasien";
  redirect(tujuan);
}
