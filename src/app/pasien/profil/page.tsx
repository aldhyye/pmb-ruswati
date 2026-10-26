import { LogOut } from "lucide-react";
import { requirePasienTertaut } from "@/lib/auth";
import { ProfilKontakForm } from "./_components/profil-kontak-form";
import { KartuBerobat } from "./_components/kartu-berobat";
import { keluarPasienAction } from "./actions";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Profil Pasien",
};

export default async function ProfilPage() {
  const { user, patient } = await requirePasienTertaut();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">
          Profil Pasien
        </h1>
        <p className="text-sm text-ink-2 mt-1">
          Informasi rekam medis pribadi dan pengaturan akun Anda.
        </p>
      </div>

      <ProfilKontakForm patient={patient} email={user.email ?? ""} />

      <KartuBerobat patient={patient} />

      {/* Tombol Keluar */}
      <div className="pt-2">
        <form action={keluarPasienAction}>
          <button
            id="pasien-keluar"
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 min-h-12 px-5 text-sm font-semibold text-danger border border-danger/30 hover:bg-danger-bg rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-danger focus-visible:ring-offset-2 cursor-pointer"
          >
            <LogOut size={18} aria-hidden />
            Keluar dari Akun
          </button>
        </form>
      </div>
    </div>
  );
}
