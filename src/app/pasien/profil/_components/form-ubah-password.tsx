"use client";

import React, { useRef } from "react";
import { useActionState } from "react";
import { KeyRound, CheckCircle2, AlertCircle } from "lucide-react";
import { FormField } from "@/components/ui/FormField";
import { Button } from "@/components/ui/Button";
import {
  ubahPasswordPasienAction,
  type ProfilActionState,
} from "../actions";

export function FormUbahPassword() {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, isPending] = useActionState<
    ProfilActionState,
    FormData
  >(async (prevState, formData) => {
    const res = await ubahPasswordPasienAction(prevState, formData);
    if (res.success) {
      formRef.current?.reset();
    }
    return res;
  }, {});

  return (
    <div className="bg-card border border-line rounded-xl p-5 space-y-4">
      <div className="flex items-center gap-2 pb-2 border-b border-line">
        <KeyRound size={18} className="text-teal-700" aria-hidden />
        <h2 className="text-base font-semibold text-ink">Ubah Kata Sandi</h2>
      </div>

      {state.success && state.message && (
        <div
          role="status"
          className="p-3 bg-success-bg border border-success/30 rounded-lg text-success text-sm flex items-center gap-2"
        >
          <CheckCircle2 size={16} aria-hidden />
          <span>{state.message}</span>
        </div>
      )}

      {state.errors && state.errors.length > 0 && (
        <div
          role="alert"
          className="p-3 bg-danger-bg border border-danger/30 rounded-lg text-danger text-sm flex items-start gap-2"
        >
          <AlertCircle size={16} className="shrink-0 mt-0.5" aria-hidden />
          <div>
            {state.errors.map((err, i) => (
              <p key={i}>{err}</p>
            ))}
          </div>
        </div>
      )}

      <form ref={formRef} action={formAction} className="space-y-4">
        <FormField
          id="passwordBaru"
          name="passwordBaru"
          type="password"
          label="Kata Sandi Baru"
          placeholder="Minimal 6 karakter"
          required
          error={state.fieldErrors?.passwordBaru?.[0]}
        />

        <FormField
          id="konfirmasiPassword"
          name="konfirmasiPassword"
          type="password"
          label="Konfirmasi Kata Sandi Baru"
          placeholder="Ulangi kata sandi baru"
          required
          error={state.fieldErrors?.konfirmasiPassword?.[0]}
        />

        <div className="flex justify-end pt-1">
          <Button
            type="submit"
            variant="primary"
            disabled={isPending}
            className="min-h-11 px-5"
          >
            {isPending ? "Memperbarui..." : "Perbarui Kata Sandi"}
          </Button>
        </div>
      </form>
    </div>
  );
}
