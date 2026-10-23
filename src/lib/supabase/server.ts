/**
 * Supabase server client (untuk Server Component, Server Action, Route Handler).
 * Hanya memakai publishable key – JANGAN gunakan service_role key di sini.
 */
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // setAll dipanggil dari Server Component – tidak bisa set cookie di sana.
            // Diabaikan; proxy.ts bertanggung jawab menyegarkan sesi.
          }
        },
      },
    },
  );
}
