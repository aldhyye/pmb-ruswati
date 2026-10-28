"use client";

import { useState } from "react";
import { useActionState } from "react";
import { UserPlus, UserCheck, Mail, AlertCircle, ArrowLeft } from "lucide-react";
import { FormField } from "@/components/ui/FormField";
import { DateField } from "@/components/DateField";
import { Button } from "@/components/ui/Button";
import { buatPasienBaruAction, type OnboardingActionState } from "../actions";

interface OnboardingViewProps {
  userEmail: string;
}

export function OnboardingView({ userEmail }: OnboardingViewProps) {
  const [mode, setMode] = useState<"pilih" | "baru" | "lama">("pilih");
  const [state, formAction, isPending] = useActionState<OnboardingActionState, FormData>(
    buatPasienBaruAction,
    {},
  );

  return (
    <div className="space-y-6">
      <div className="text-center sm:text-left">
        <h1 className="text-2xl font-semibold text-ink leading-tight">
          Lengkapi Akun Anda
        </h1>
        <p className="text-sm text-ink-2 mt-1">
          Hubungkan akun Anda dengan data rekam medis untuk mulai membuat janji
          dan melihat riwayat pemeriksaan.
        </p>
      </div>

      {mode === "pilih" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Opsi 1: Pasien Baru */}
          <button
            type="button"
            onClick={() => setMode("baru")}
            className="flex flex-col items-start p-5 bg-card border border-line rounded-xl hover:border-teal-700/60 hover:bg-teal-50/20 text-left transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700 focus-visible:ring-offset-2 min-h-35"
          >
            <div className="w-10 h-10 rounded-lg bg-teal-50 flex items-center justify-center text-teal-700 mb-3">
              <UserPlus size={20} aria-hidden />
            </div>
            <h2 className="text-base font-semibold text-ink">
              Saya pasien baru
            </h2>
            <p className="text-xs text-ink-2 mt-1 leading-relaxed">
              Daftarkan diri Anda untuk pertama kali jika belum pernah berobat di
              PMB Ruswati.
            </p>
          </button>

          {/* Opsi 2: Pasien Lama */}
          <button
            type="button"
            onClick={() => setMode("lama")}
            className="flex flex-col items-start p-5 bg-card border border-line rounded-xl hover:border-teal-700/60 hover:bg-teal-50/20 text-left transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700 focus-visible:ring-offset-2 min-h-35"
          >
            <div className="w-10 h-10 rounded-lg bg-teal-50 flex items-center justify-center text-teal-700 mb-3">
              <UserCheck size={20} aria-hidden />
            </div>
            <h2 className="text-base font-semibold text-ink">
              Saya pernah berobat di sini
            </h2>
            <p className="text-xs text-ink-2 mt-1 leading-relaxed">
              Bidan akan menghubungkan akun ini dengan berkas rekam medis Anda.
            </p>
          </button>
        </div>
      )}

      {mode === "lama" && (
        <div className="bg-card border border-line rounded-xl p-6 space-y-4">
          <button
            type="button"
            onClick={() => setMode("pilih")}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-2 hover:text-teal-700 min-h-12 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded-sm"
          >
            <ArrowLeft size={16} aria-hidden />
            Kembali ke pilihan
          </button>

          <div className="flex items-start gap-3 p-4 bg-sunken rounded-lg border border-line">
            <Mail size={20} className="text-teal-700 shrink-0 mt-0.5" aria-hidden />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-ink">
                Petunjuk Penautan Akun
              </p>
              <p className="text-sm text-ink-2 leading-relaxed">
                Bidan akan menautkan akun Anda ke data berobat Anda setelah
                memastikan identitas. Sebutkan alamat email ini:{" "}
                <span className="font-semibold text-ink break-all underline decoration-teal-700">
                  {userEmail}
                </span>
              </p>
            </div>
          </div>
        </div>
      )}

      {mode === "baru" && (
        <div className="bg-card border border-line rounded-xl p-6 space-y-5">
          <button
            type="button"
            onClick={() => setMode("pilih")}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-2 hover:text-teal-700 min-h-12 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded-sm"
          >
            <ArrowLeft size={16} aria-hidden />
            Kembali ke pilihan
          </button>

          {state.errors && state.errors.length > 0 && (
            <div
              role="alert"
              className="p-3.5 bg-danger-bg border border-danger/30 rounded-lg text-danger text-sm flex items-start gap-2.5"
            >
              <AlertCircle size={18} className="shrink-0 mt-0.5" aria-hidden />
              <div>
                {state.errors.map((err, i) => (
                  <p key={i}>{err}</p>
                ))}
              </div>
            </div>
          )}

          <form action={formAction} className="space-y-4">
            <FormField
              label="Nama Lengkap Pasien"
              name="nama"
              id="nama"
              required
              placeholder="Contoh: Siti Rahmawati"
              error={state.fieldErrors?.nama?.[0]}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <DateField
                label="Tanggal Lahir"
                name="tanggalLahir"
                id="tanggalLahir"
                required
                error={state.fieldErrors?.tanggalLahir?.[0]}
              />

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="jenisKelamin"
                  className="text-sm font-medium text-ink leading-tight"
                >
                  Jenis Kelamin
                </label>
                <select
                  name="jenisKelamin"
                  id="jenisKelamin"
                  required
                  defaultValue="PEREMPUAN"
                  className="w-full min-h-12 px-3 py-2 text-base text-ink bg-white border border-line rounded-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700 focus-visible:ring-offset-2"
                >
                  <option value="PEREMPUAN">Perempuan</option>
                  <option value="LAKI_LAKI">Laki-laki</option>
                </select>
                {state.fieldErrors?.jenisKelamin?.[0] && (
                  <p className="text-xs text-danger">
                    {state.fieldErrors.jenisKelamin[0]}
                  </p>
                )}
              </div>
            </div>

            <FormField
              label="Nama Orang Tua / Wali (Wajib untuk balita < 5 tahun)"
              name="namaOrangTua"
              id="namaOrangTua"
              placeholder="Contoh: Ahmad Subagyo"
              error={state.fieldErrors?.namaOrangTua?.[0]}
            />

            <FormField
              label="Alamat Domisili"
              name="alamat"
              id="alamat"
              required
              placeholder="Contoh: RT 02 RW 01 Desa Dukuhwaluh"
              error={state.fieldErrors?.alamat?.[0]}
            />

            <FormField
              label="Nomor Telepon / WhatsApp"
              name="telepon"
              id="telepon"
              type="tel"
              placeholder="Contoh: 081234567890"
              error={state.fieldErrors?.telepon?.[0]}
            />

            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                disabled={isPending}
                className="w-full"
              >
                {isPending ? "Menyimpan Data..." : "Simpan dan Mulai Gunakan"}
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
