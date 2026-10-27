"use server";

import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { lupaSandiSchema } from "@/lib/validation/auth";

export interface LupaSandiActionState {
  success?: boolean;
  message?: string;
  errors?: string[];
  fieldErrors?: Record<string, string[]>;
}

export async function kirimResetPasswordAction(
  _prevState: LupaSandiActionState,
  formData: FormData,
): Promise<LupaSandiActionState> {
  const rawEmail = formData.get("email");
  const parsed = lupaSandiSchema.safeParse({ email: rawEmail });

  if (!parsed.success) {
    const flat = parsed.error.flatten();
    return {
      errors: flat.formErrors,
      fieldErrors: flat.fieldErrors,
    };
  }

  const { email } = parsed.data;
  const headerList = await headers();
  const host =
    headerList.get("x-forwarded-host") ||
    headerList.get("host") ||
    "localhost:3000";
  const proto = headerList.get("x-forwarded-proto") || "http";
  const origin = `${proto}://${host}`;

  const redirectTo = `${origin}/auth/callback?next=/atur-ulang-sandi`;

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo,
    });

    if (error) {
      const msg = error.message?.toLowerCase() || "";
      if (
        error.status === 429 ||
        msg.includes("rate limit") ||
        msg.includes("too many requests") ||
        msg.includes("over_email_send_rate_limit")
      ) {
        return {
          errors: [
            "Terlalu banyak permintaan pemulihan kata sandi. Mohon tunggu beberapa saat sebelum mencoba lagi.",
          ],
        };
      }
      // Error lain sengaja diabaikan untuk mengembalikan pesan netral
    }

    return {
      success: true,
      message:
        "Jika email terdaftar, tautan telah dikirim ke alamat email Anda. Periksa kotak masuk atau spam.",
    };
  } catch {
    return {
      errors: [
        "Terjadi kendala saat mengirim email pemulihan. Periksa koneksi internet Anda lalu coba lagi.",
      ],
    };
  }
}
