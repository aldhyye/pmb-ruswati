"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { aturUlangSandiSchema } from "@/lib/validation/auth";
import { petaGalatAuthSupabase } from "@/lib/auth-galat";

export interface AturUlangActionState {
  errors?: string[];
  fieldErrors?: Record<string, string[]>;
}

export async function aturUlangSandiAction(
  _prevState: AturUlangActionState,
  formData: FormData,
): Promise<AturUlangActionState> {
  const rawData = {
    password: formData.get("password"),
    konfirmasiPassword: formData.get("konfirmasiPassword"),
  };

  const parsed = aturUlangSandiSchema.safeParse(rawData);
  if (!parsed.success) {
    const flat = parsed.error.flatten();
    return {
      errors: flat.formErrors,
      fieldErrors: flat.fieldErrors,
    };
  }

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      errors: [
        "Sesi pemulihan kata sandi tidak valid atau telah kedaluwarsa. Silakan minta tautan baru.",
      ],
    };
  }

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    return {
      errors: [petaGalatAuthSupabase(error)],
    };
  }

  await supabase.auth.signOut();
  redirect("/masuk?pesan=sandi_diperbarui");
}
