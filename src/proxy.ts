/**
 * Next.js 16 Proxy (pengganti middleware.ts).
 * Tugas:
 * 1. Melewati rute publik (/, /masuk, /daftar, /lupa-sandi, /auth/callback)
 *    tanpa panggilan jaringan Auth.
 * 2. Menyegarkan sesi Supabase lewat `supabase.auth.getClaims()` pada rute
 *    terproteksi (/bidan/*, /pasien/*, /atur-ulang-sandi, /api/*) dan menulis
 *    cookie hasil refresh ke request maupun response (termasuk saat redirect).
 * 3. Melakukan redirect optimistis ke /masuk?redirect=... bila tidak ada klaim
 *    valid pada /bidan/* atau /pasien/*.
 *
 * CATATAN KEAMANAN: Hasil `getClaims()` di proxy HANYA dipakai untuk penyegaran
 * cookie sesi dan redirect optimistis. Otorisasi sesungguhnya tetap wajib memakai
 * `getUser()` dan pembacaan `Profile.role` dari database lewat `requireBidan()`,
 * `requirePasien()`, dan `requirePasienTertaut()` di `src/lib/auth.ts`.
 */
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";

/**
 * Memeriksa apakah pathname adalah rute publik yang tidak memerlukan
 * penyegaran sesi atau pemeriksaan klaim di proxy.
 */
export function adalahRutePublik(pathname: string): boolean {
  return (
    pathname === "/" ||
    pathname === "/masuk" ||
    pathname === "/daftar" ||
    pathname === "/lupa-sandi" ||
    pathname.startsWith("/auth/callback")
  );
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (adalahRutePublik(pathname)) {
    return NextResponse.next({
      request,
    });
  }

  let response = NextResponse.next({
    request,
  });

  const cookieHasilRefresh: Array<{
    name: string;
    value: string;
    options?: CookieOptions;
  }> = [];

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
            cookieHasilRefresh.push({ name, value, options });
          });
        },
      },
    },
  );

  // Verifikasi klaim JWT dan segarkan token bila kedaluwarsa (memicu setAll).
  const { data, error } = await supabase.auth.getClaims();
  const claims = !error ? (data?.claims ?? null) : null;

  const wajibLogin =
    pathname.startsWith("/bidan") || pathname.startsWith("/pasien");

  if (wajibLogin && !claims) {
    const masukUrl = new URL("/masuk", request.url);
    masukUrl.searchParams.set("redirect", pathname);
    const redirectResponse = NextResponse.redirect(masukUrl);
    cookieHasilRefresh.forEach(({ name, value, options }) => {
      redirectResponse.cookies.set(name, value, options);
    });
    return redirectResponse;
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Cocokkan semua path kecuali:
     * - _next/       (semua internal Next.js: static, image, HMR, data)
     * - favicon.ico, sitemap.xml, robots.txt (metadata)
     * - berkas publik dengan ekstensi (mis. .png, .svg)
     */
    "/((?!_next/|favicon\\.ico|sitemap\\.xml|robots\\.txt|.*\\.\\w+$).*)",
  ],
};
