"use client";

import React, { useActionState, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, CheckCircle2 } from "lucide-react";
import { daftarAction, type ActionState } from "./actions";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import {
  TurnstileWidget,
  getTurnstileSiteKey,
} from "@/components/ui/TurnstileWidget";

const initialState: ActionState = {};

export default function DaftarPage() {
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const [showPassword, setShowPassword] = useState(false);

  const [state, action, isPending] = useActionState(
    async (prev: ActionState, formData: FormData) => {
      try {
        return await daftarAction(prev, formData);
      } finally {
        setResetKey((k) => k + 1);
      }
    },
    initialState,
  );

  const wajibCaptcha = Boolean(getTurnstileSiteKey());
  const tombolNonaktif = isPending || (wajibCaptcha && !captchaToken);

  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-12 bg-paper">
      <div className="w-full max-w-sm">
        {/* Kop */}
        <div className="mb-8 text-center">
          <p className="text-xs font-medium tracking-widest uppercase text-ink-2 mb-1">
            Praktik Mandiri Bidan
          </p>
          <h1 className="text-2xl font-semibold text-ink">
            PMB Ruswati
          </h1>
        </div>

        {/* Kartu */}
        <div className="bg-white border border-line rounded-lg p-6">
          <h2 className="text-base font-semibold text-ink mb-6">
            Buat akun pasien
          </h2>

          {/* Pesan sukses konfirmasi email */}
          {state.success && state.message && (
            <div
              role="status"
              className="mb-5 rounded-lg border border-success/30 bg-success-bg p-3.5 text-sm text-success flex items-start gap-2.5"
            >
              <CheckCircle2 size={18} className="shrink-0 mt-0.5" aria-hidden />
              <span>{state.message}</span>
            </div>
          )}

          {/* Ringkasan error global */}
          {state.errors && state.errors.length > 0 && (
            <div
              role="alert"
              className="mb-5 rounded-sm border border-danger bg-danger-bg px-4 py-3"
            >
              <ul className="list-none space-y-1">
                {state.errors.map((err) => (
                  <li key={err} className="text-sm text-danger">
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

            <div className="space-y-1.5">
              <FormField
                id="daftar-password"
                label="Kata Sandi"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Minimal 8 karakter, huruf dan angka"
                error={state.fieldErrors?.password?.[0]}
                suffix={
                  <button
                    type="button"
                    aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                    onClick={() => setShowPassword((v) => !v)}
                    className="flex items-center justify-center w-10 h-10 rounded-[6px] text-ink-2 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
                  >
                    {showPassword ? (
                      <EyeOff size={16} aria-hidden />
                    ) : (
                      <Eye size={16} aria-hidden />
                    )}
                  </button>
                }
              />
              <p className="text-xs text-ink-2">
                Minimal 8 karakter, wajib mengandung huruf dan angka.
              </p>
            </div>

            <p className="text-xs text-ink-2">
              Akun baru otomatis terdaftar sebagai pasien.
            </p>

            <TurnstileWidget
              token={captchaToken}
              onTokenChange={setCaptchaToken}
              resetKey={resetKey}
            />

            <Button
              id="daftar-submit"
              type="submit"
              variant="primary"
              fullWidth
              disabled={tombolNonaktif}
              aria-busy={isPending}
            >
              {isPending ? "Mendaftar…" : "Daftar"}
            </Button>
          </form>
        </div>

        {/* Tautan masuk */}
        <p className="mt-5 text-center text-sm text-ink-2">
          Sudah punya akun?{" "}
          <Link
            href="/masuk"
            className="font-medium text-teal-700 hover:text-teal-800 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded"
          >
            Masuk
          </Link>
        </p>
      </div>
    </main>
  );
}
