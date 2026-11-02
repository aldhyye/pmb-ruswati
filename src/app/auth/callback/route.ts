import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";

const ALLOWED_OTP_TYPES: ReadonlySet<EmailOtpType> = new Set([
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
]);

export function sanitasiRedirectPath(
  input: string | null | undefined,
  fallback: string = "/atur-ulang-sandi",
): string {
  if (!input || typeof input !== "string") {
    return fallback;
  }
  const trimmed = input.trim();
  // Tolak URL absolut dengan skema protokol (mis. http:, https:, javascript:, data:)
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    return fallback;
  }
  // Wajib berawalan tepat satu slash '/', dan karakter kedua BUKAN '/' atau '\'
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return fallback;
  }
  // Tolak bila memuat backslash di mana pun (mencegah bypass normalisasi peramban)
  if (trimmed.includes("\\")) {
    return fallback;
  }
  // Tolak karakter kontrol seperti newline, carriage return, tab
  if (/[\r\n\t]/.test(trimmed)) {
    return fallback;
  }
  return trimmed;
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const rawType = searchParams.get("type");
  const rawNext = searchParams.get("next") || searchParams.get("redirect_to") || searchParams.get("redirectTo");

  // Lindungi dari open redirect
  const safeNext = sanitasiRedirectPath(rawNext, "/atur-ulang-sandi");

  const isEmailChangeFlow =
    rawType === "email_change" || safeNext.startsWith("/pasien/profil");

  const supabase = await createClient();
  let verified = false;

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      verified = true;
    }
  } else if (tokenHash && rawType && ALLOWED_OTP_TYPES.has(rawType as EmailOtpType)) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: rawType as EmailOtpType,
    });
    if (!error) {
      verified = true;
    }
  }

  if (verified) {
    // Sinkronkan profiles.email bila pengguna baru saja mengonfirmasi perubahan email
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const emailTerbaru = user?.email?.trim();
      if (user?.id && emailTerbaru) {
        await prisma.profile.updateMany({
          where: {
            id: user.id,
            NOT: { email: emailTerbaru },
          },
          data: {
            email: emailTerbaru,
          },
        });
      }
    } catch {
      // Sinkronisasi cadangan tetap berjalan di src/lib/auth.ts saat pembacaan profil
    }

    return NextResponse.redirect(`${origin}${safeNext}`);
  }

  if (isEmailChangeFlow) {
    return NextResponse.redirect(
      `${origin}/pasien/profil?pesan=email_gagal`,
    );
  }

  // Jika kode tidak ada atau gagal ditukar pada alur lupa sandi
  return NextResponse.redirect(`${origin}/lupa-sandi?pesan=sesi_habis`);
}
