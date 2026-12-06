"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { masukSchema } from "@/lib/validation/auth";
import {
  PESAN_GALAT_AUTH,
  adalahGalatKredensialSalah,
  petaGalatAuthSupabase,
} from "@/lib/auth-galat";
import {
  buatKunciAkun,
  buatKunciIp,
  ekstrakIpKlien,
} from "@/lib/auth-throttle";
import {
  cekKunciLogin,
  catatKegagalanLogin,
  resetThrottleAkun,
} from "@/lib/queries/auth-throttle";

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

  // Hitung kunci hash akun & IP (tanpa menyimpan email atau IP asli)
  const kunciAkun = buatKunciAkun(parsed.data.email);
  let kunciIp: string | null = null;
  try {
    const headerStore = await headers();
    const ipKlien = ekstrakIpKlien(headerStore.get("x-forwarded-for"));
    kunciIp = ipKlien ? buatKunciIp(ipKlien) : null;
  } catch {
    kunciIp = null;
  }

  // Tolak langsung sebelum memanggil Supabase bila akun atau IP sedang terkunci
  const sedangTerkunci = await cekKunciLogin(kunciAkun, kunciIp);
  if (sedangTerkunci) {
    return { errors: [PESAN_GALAT_AUTH.RATE_LIMIT] };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
    ...(captchaToken ? { options: { captchaToken } } : {}),
  });

  if (error) {
    // Catat kegagalan hanya untuk galat kredensial salah (bukan CAPTCHA atau jaringan)
    if (adalahGalatKredensialSalah(error)) {
      await catatKegagalanLogin(kunciAkun, kunciIp);
    }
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

  // Berhasil masuk: reset hitungan percobaan gagal akun
  await resetThrottleAkun(kunciAkun);

  const tujuan = profile.role === "BIDAN" ? "/bidan" : "/pasien";
  redirect(tujuan);
}
