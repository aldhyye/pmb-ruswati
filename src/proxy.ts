/**
 * Next.js 16 Proxy (pengganti middleware.ts).
 * Tugas:
 * 1. Menyegarkan sesi Supabase pada setiap permintaan.
 * 2. /bidan/* → hanya BIDAN; selain itu redirect ke /masuk.
 * 3. /pasien/* → hanya pengguna yang sudah login; selain itu redirect ke /masuk.
 *
 * CATATAN KEAMANAN: Proxy hanya melakukan optimistic redirect berbasis cookie
 * sesi. Otorisasi sesungguhnya tetap dilakukan di Server Component / Server
 * Action lewat requireBidan() / requirePasienOwn() di src/lib/auth.ts.
 */
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({
    request,
  });

  // Buat Supabase client yang dapat membaca & menulis cookie pada request/response.
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          // Tulis cookie ke request (agar dibaca downstream) DAN response (agar dikirim ke browser).
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // Segarkan sesi – ini juga memperbarui cookie bila token akan kedaluwarsa.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  // Rute /bidan/* – wajib login; peran BIDAN dicek di server (auth.ts).
  if (pathname.startsWith("/bidan")) {
    if (!user) {
      const masukUrl = new URL("/masuk", request.url);
      masukUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(masukUrl);
    }
  }

  // Rute /pasien/* – wajib login; kepemilikan data dicek di server (auth.ts).
  if (pathname.startsWith("/pasien")) {
    if (!user) {
      const masukUrl = new URL("/masuk", request.url);
      masukUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(masukUrl);
    }
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Cocokkan semua path kecuali:
     * - _next/static  (berkas statis)
     * - _next/image   (optimasi gambar)
     * - favicon.ico, sitemap.xml, robots.txt (metadata)
     * - berkas publik dengan ekstensi (mis. .png, .svg)
     */
    "/((?!_next/static|_next/image|favicon\\.ico|sitemap\\.xml|robots\\.txt|.*\\.\\w+$).*)",
  ],
};
