import { redirect } from "next/navigation";
import { requirePasienOwn } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { LogOut, User } from "lucide-react";

export const instant = false;
export const metadata = { title: "Portal Pasien" };

export default async function PasienPage() {
  const { user } = await requirePasienOwn();

  async function keluarAction() {
    "use server";
    const supabase = await createClient();
    await supabase.auth.signOut();
    redirect("/masuk");
  }

  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-12 bg-[#FBF8F3]">
      <div className="w-full max-w-sm">
        <div className="bg-white border border-[#E4DDD0] rounded-[16px] p-6 space-y-6">
          {/* Sapaan */}
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0 w-10 h-10 rounded-full bg-[#E3F0EE] flex items-center justify-center">
              <User size={18} className="text-[#0F5C55]" aria-hidden />
            </div>
            <div>
              <p className="text-xs font-medium text-[#55625F] uppercase tracking-wide mb-0.5">
                Pasien
              </p>
              <p className="text-sm font-semibold text-[#1E2A28] break-all">
                {user.email}
              </p>
            </div>
          </div>

          <p className="text-sm text-[#55625F]">
            Selamat datang di portal pasien. Fitur booking dan riwayat kunjungan akan segera tersedia.
          </p>

          {/* Tombol keluar */}
          <form action={keluarAction}>
            <button
              id="pasien-keluar"
              type="submit"
              className="inline-flex items-center gap-2 min-h-12 px-5 text-sm font-medium rounded-[12px] border border-[#E4DDD0] text-[#B3261E] hover:bg-[#FCE8E6] transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#0F5C55] focus-visible:ring-offset-2 w-full justify-center cursor-pointer"
            >
              <LogOut size={16} aria-hidden />
              Keluar
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
