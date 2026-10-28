import Link from "next/link";
import { LogOut, Users, ArrowRight } from "lucide-react";
import { requirePasienTertaut } from "@/lib/auth";
import { UkuranTeksPilihan } from "@/components/ui/UkuranTeksPilihan";
import { ProfilKontakForm } from "./_components/profil-kontak-form";
import { FormUbahPassword } from "./_components/form-ubah-password";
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
        <h1 className="text-2xl font-semibold text-ink leading-tight">
          Profil Pasien
        </h1>
        <p className="text-sm text-ink-2 mt-1">
          Informasi rekam medis pribadi dan pengaturan akun Anda.
        </p>
      </div>

      {/* Tautan Manajemen Anggota Keluarga */}
      <Link
        href="/pasien/keluarga"
        className="p-4 bg-card border border-line rounded-xl flex items-center justify-between hover:border-teal-700/60 hover:bg-teal-50/20 transition-all min-h-14 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-teal-50 flex items-center justify-center text-teal-700 shrink-0">
            <Users size={20} aria-hidden />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-ink">
              Anggota Keluarga Terhubung
            </h2>
            <p className="text-xs text-ink-2">
              Kelola data rekam medis ibu, anak, dan anggota keluarga lain.
            </p>
          </div>
        </div>
        <ArrowRight size={18} className="text-teal-700 shrink-0" aria-hidden />
      </Link>

      {/* Pengaturan Tampilan: ukuran teks (disimpan di perangkat ini) */}
      <section
        aria-labelledby="judul-tampilan"
        className="bg-card border border-line rounded-xl p-5 space-y-3"
      >
        <h2 id="judul-tampilan" className="text-base font-semibold text-ink">
          Tampilan
        </h2>
        <UkuranTeksPilihan />
        <p className="text-sm text-ink-2">
          Pilih &quot;Besar&quot; bila tulisan terasa kecil. Pilihan ini hanya berlaku di
          perangkat ini.
        </p>
      </section>

      {/* Formulir Ubah Kontak */}
      <ProfilKontakForm patient={patient} email={user.email ?? ""} />

      {/* Formulir Ubah Kata Sandi */}
      <FormUbahPassword />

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

