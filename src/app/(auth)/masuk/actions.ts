"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { masukSchema } from "@/lib/validation/auth";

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

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    // Pesan generik – jangan ungkap detail email/sandi tidak cocok secara terpisah
    return {
      errors: ["Email atau kata sandi salah. Silakan coba lagi."],
    };
  }

  // Validasi sesi & ambil user
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { errors: ["Gagal mendapatkan sesi. Silakan coba lagi."] };
  }

  // Ambil peran dari database – jangan percaya klaim klien
  const profile = await prisma.profile.findUnique({ where: { id: user.id } });
  const tujuan = profile?.role === "BIDAN" ? "/bidan" : "/pasien";
  redirect(tujuan);
}
