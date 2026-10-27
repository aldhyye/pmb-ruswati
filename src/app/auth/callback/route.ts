import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/atur-ulang-sandi";

  // Lindungi dari open redirect (hanya izinkan relative path lokal berawalan satu '/')
  const safeNext =
    next.startsWith("/") && !next.startsWith("//") ? next : "/atur-ulang-sandi";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${safeNext}`);
    }
  }

  // Jika kode tidak ada atau gagal ditukar (kedaluwarsa / sudah terpakai)
  return NextResponse.redirect(`${origin}/lupa-sandi?pesan=sesi_habis`);
}
