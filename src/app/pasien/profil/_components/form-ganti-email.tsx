"use client";

import { Suspense, useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, AlertCircle, Info, Mail } from "lucide-react";
import { FormField } from "@/components/ui/FormField";
import { Button } from "@/components/ui/Button";
import {
  gantiEmailPasienAction,
  type ProfilActionState,
} from "../actions";

interface FormGantiEmailProps {
  emailSaatIni: string;
}

function StatusKonfirmasiEmailBanner() {
  const searchParams = useSearchParams();
  const pesan = searchParams.get("pesan");

  if (pesan === "email_diperbarui") {
    return (
      <div
        role="status"
        className="p-3.5 bg-success-bg border border-success/30 rounded-lg text-success text-sm flex items-start gap-2"
      >
        <CheckCircle2 size={18} className="shrink-0 mt-0.5" aria-hidden />
        <span>Alamat email akun Anda berhasil diperbarui dan dikonfirmasi.</span>
      </div>
    );
  }

  if (pesan === "email_gagal") {
    return (
      <div
        role="alert"
        className="p-3.5 bg-danger-bg border border-danger/30 rounded-lg text-danger text-sm flex items-start gap-2"
      >
        <AlertCircle size={18} className="shrink-0 mt-0.5" aria-hidden />
        <span>
          Tautan konfirmasi perubahan email tidak valid atau telah kedaluwarsa.
          Silakan ajukan kembali perubahan email Anda.
        </span>
      </div>
    );
  }

  return null;
}

export function FormGantiEmail({ emailSaatIni }: FormGantiEmailProps) {
  const [state, formAction, isPending] = useActionState<
    ProfilActionState,
    FormData
  >(gantiEmailPasienAction, {});

  return (
    <div className="bg-card border border-line rounded-xl p-5 sm:p-6 space-y-4">
      <div className="flex items-center gap-2 pb-2 border-b border-line">
        <Mail size={18} className="text-teal-700" aria-hidden />
        <h2 className="text-base font-semibold text-ink">Ganti Email Akun</h2>
      </div>

      <Suspense fallback={null}>
        <StatusKonfirmasiEmailBanner />
      </Suspense>

      <div className="p-3 bg-sunken rounded-lg flex items-start gap-2.5 text-xs text-ink-2">
        <Info size={16} className="text-teal-700 shrink-0 mt-0.5" aria-hidden />
        <div className="space-y-1">
          <p>
            Email aktif saat ini:{" "}
            <span className="font-semibold text-ink break-all">
              {emailSaatIni || "—"}
            </span>
          </p>
          <p>
            Perubahan alamat email baru akan aktif setelah Anda menekan tautan
            konfirmasi yang dikirim ke kotak masuk email baru Anda.
          </p>
        </div>
      </div>

      {state.success && state.message && (
        <div
          role="status"
          className="p-3.5 bg-success-bg border border-success/30 rounded-lg text-success text-sm flex items-start gap-2"
        >
          <CheckCircle2 size={18} className="shrink-0 mt-0.5" aria-hidden />
          <span>{state.message}</span>
        </div>
      )}

      {state.errors && state.errors.length > 0 && (
        <div
          role="alert"
          className="p-3.5 bg-danger-bg border border-danger/30 rounded-lg text-danger text-sm flex items-start gap-2"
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
          label="Alamat Email Baru"
          name="emailBaru"
          id="emailBaru"
          type="email"
          required
          autoComplete="email"
          placeholder="nama@contoh.com"
          error={state.fieldErrors?.emailBaru?.[0]}
        />

        <div className="pt-2">
          <Button type="submit" variant="secondary" disabled={isPending}>
            {isPending ? "Mengirim..." : "Ganti Email"}
          </Button>
        </div>
      </form>
    </div>
  );
}

