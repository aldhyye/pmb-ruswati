"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { daftarSchema } from "@/lib/validation/auth";

export type ActionState = {
  errors?: string[];
  fieldErrors?: Record<string, string[]>;
};

export async function daftarAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const raw = {
    nama: formData.get("nama"),
    email: formData.get("email"),
    password: formData.get("password"),
  };

  // Validasi Zod di sisi server
  const parsed = daftarSchema.safeParse(raw);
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
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: {
        // nama disimpan di user_metadata; pemicu DB akan membuat profil PASIEN
        nama: parsed.data.nama,
      },
    },
  });

  if (error) {
    // Periksa kode error Supabase
    if (error.code === "user_already_exists" || error.message?.includes("already registered")) {
      return {
        errors: ["Email sudah terdaftar. Silakan masuk atau gunakan email lain."],
      };
    }
    return {
      errors: [`Gagal mendaftar: ${error.message}`],
    };
  }

  // Pendaftaran berhasil – arahkan ke /pasien (peran PASIEN otomatis dari pemicu DB)
  redirect("/pasien");
}
