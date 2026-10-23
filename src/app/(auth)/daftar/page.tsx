"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { daftarAction, type ActionState } from "./actions";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";

const initialState: ActionState = {};

export default function DaftarPage() {
  const [state, action, isPending] = useActionState(daftarAction, initialState);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-12 bg-[#FBF8F3]">
      <div className="w-full max-w-sm">
        {/* Kop */}
        <div className="mb-8 text-center">
          <p className="text-xs font-medium tracking-widest uppercase text-[#55625F] mb-1">
            Praktik Mandiri Bidan
          </p>
          <h1 className="text-2xl font-semibold text-[#1E2A28]">
            PMB Ruswati
          </h1>
        </div>

        {/* Kartu */}
        <div className="bg-white border border-[#E4DDD0] rounded-[16px] p-6">
          <h2 className="text-base font-semibold text-[#1E2A28] mb-6">
            Buat akun pasien
          </h2>

          {/* Ringkasan error global */}
          {state.errors && state.errors.length > 0 && (
            <div
              role="alert"
              className="mb-5 rounded-[8px] border border-[#B3261E] bg-[#FCE8E6] px-4 py-3"
            >
              <ul className="list-none space-y-1">
                {state.errors.map((err) => (
                  <li key={err} className="text-sm text-[#B3261E]">
                    {err}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <form action={action} noValidate className="space-y-4">
            <FormField
              id="daftar-nama"
              label="Nama Lengkap"
              name="nama"
              type="text"
              autoComplete="name"
              placeholder="Nama sesuai KTP"
              error={state.fieldErrors?.nama?.[0]}
            />

            <FormField
              id="daftar-email"
              label="Email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="nama@contoh.com"
              error={state.fieldErrors?.email?.[0]}
            />

            <FormField
              id="daftar-password"
              label="Kata Sandi"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Minimal 8 karakter"
              error={state.fieldErrors?.password?.[0]}
              suffix={
                <button
                  type="button"
                  aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                  onClick={() => setShowPassword((v) => !v)}
                  className="flex items-center justify-center w-10 h-10 rounded-[6px] text-[#55625F] hover:text-[#1E2A28] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F5C55]"
                >
                  {showPassword ? (
                    <EyeOff size={16} aria-hidden />
                  ) : (
                    <Eye size={16} aria-hidden />
                  )}
                </button>
              }
            />

            <p className="text-xs text-[#55625F]">
              Akun baru otomatis terdaftar sebagai pasien.
            </p>

            <Button
              id="daftar-submit"
              type="submit"
              variant="primary"
              fullWidth
              disabled={isPending}
              aria-busy={isPending}
            >
              {isPending ? "Mendaftar…" : "Daftar"}
            </Button>
          </form>
        </div>

        {/* Tautan masuk */}
        <p className="mt-5 text-center text-sm text-[#55625F]">
          Sudah punya akun?{" "}
          <Link
            href="/masuk"
            className="font-medium text-[#0F5C55] hover:text-[#0B4540] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F5C55] rounded"
          >
            Masuk
          </Link>
        </p>
      </div>
    </main>
  );
}
