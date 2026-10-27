import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { FormAturUlangSandi } from "./_components/form-atur-ulang-sandi";

export const metadata = {
  title: "Atur Ulang Kata Sandi | PMB Ruswati",
};

export default async function AturUlangSandiPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Wajib memiliki sesi pemulihan yang valid dari penukaran kode PKCE
  if (!user) {
    redirect("/lupa-sandi?pesan=sesi_habis");
  }

  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-12 bg-paper">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center">
          <p className="text-xs font-medium tracking-widest uppercase text-ink-2 mb-1">
            Praktik Mandiri Bidan
          </p>
          <h1 className="text-2xl font-semibold text-ink">PMB Ruswati</h1>
        </div>

        <div className="bg-card border border-line rounded-xl p-6 shadow-none space-y-4">
          <div>
            <h2 className="text-base font-semibold text-ink">
              Atur Ulang Kata Sandi
            </h2>
            <p className="text-xs text-ink-2 mt-1">
              Buat kata sandi baru untuk akun Anda (minimal 8 karakter).
            </p>
          </div>

          <FormAturUlangSandi />
        </div>
      </div>
    </main>
  );
}
