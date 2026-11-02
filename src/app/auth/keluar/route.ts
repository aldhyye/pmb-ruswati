import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { origin } = new URL(request.url);
  const supabase = await createClient();

  try {
    await supabase.auth.signOut();
  } catch {
    // Abaikan jika sudah tidak ada sesi
  }

  const response = NextResponse.redirect(new URL("/masuk", origin));
  return response;
}

