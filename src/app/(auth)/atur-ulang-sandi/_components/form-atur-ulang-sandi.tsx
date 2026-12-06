"use client";

import { useActionState, useState } from "react";
import { Eye, EyeOff, AlertCircle } from "lucide-react";
import { FormField } from "@/components/ui/FormField";
import { Button } from "@/components/ui/Button";
import {
  aturUlangSandiAction,
  type AturUlangActionState,
} from "../actions";

export function FormAturUlangSandi() {
  const [state, formAction, isPending] = useActionState<
    AturUlangActionState,
    FormData
  >(aturUlangSandiAction, {});

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  return (
    <div className="space-y-4">
      {state.errors && state.errors.length > 0 && (
        <div
          role="alert"
          className="p-3.5 bg-danger-bg border border-danger/30 rounded-lg text-sm text-danger flex items-start gap-2"
        >
          <AlertCircle size={18} className="shrink-0 mt-0.5" aria-hidden />
          <div className="space-y-0.5">
            {state.errors.map((err, i) => (
              <p key={i} className="text-xs">
                {err}
              </p>
            ))}
          </div>
        </div>
      )}

      <form action={formAction} className="space-y-4">
        <div className="space-y-1.5">
          <FormField
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            label="Kata Sandi Baru"
            placeholder="Minimal 8 karakter, huruf dan angka"
            autoComplete="new-password"
            required
            error={state.fieldErrors?.password?.[0]}
            suffix={
              <button
                type="button"
                aria-label={showPassword ? "Sembunyikan sandi" : "Tampilkan sandi"}
                onClick={() => setShowPassword((v) => !v)}
                className="p-2 text-ink-2 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded"
              >
                {showPassword ? <EyeOff size={16} aria-hidden /> : <Eye size={16} aria-hidden />}
              </button>
            }
          />
          <p className="text-xs text-ink-2">
            Minimal 8 karakter, wajib mengandung huruf dan angka.
          </p>
        </div>

        <FormField
          id="konfirmasiPassword"
          name="konfirmasiPassword"
          type={showConfirm ? "text" : "password"}
          label="Konfirmasi Kata Sandi Baru"
          placeholder="Ketik ulang kata sandi baru"
          autoComplete="new-password"
          required
          error={state.fieldErrors?.konfirmasiPassword?.[0]}
          suffix={
            <button
              type="button"
              aria-label={showConfirm ? "Sembunyikan sandi" : "Tampilkan sandi"}
              onClick={() => setShowConfirm((v) => !v)}
              className="p-2 text-ink-2 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded"
            >
              {showConfirm ? <EyeOff size={16} aria-hidden /> : <Eye size={16} aria-hidden />}
            </button>
          }
        />

        <Button
          type="submit"
          variant="primary"
          fullWidth
          disabled={isPending}
          className="min-h-12"
        >
          {isPending ? "Menyimpan Kata Sandi..." : "Simpan Kata Sandi Baru"}
        </Button>
      </form>
    </div>
  );
}
