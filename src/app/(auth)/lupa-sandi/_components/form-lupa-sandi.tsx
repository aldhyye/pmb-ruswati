"use client";

import React, { useActionState, useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, AlertCircle, ArrowLeft } from "lucide-react";
import { FormField } from "@/components/ui/FormField";
import { Button } from "@/components/ui/Button";
import {
  TurnstileWidget,
  getTurnstileSiteKey,
} from "@/components/ui/TurnstileWidget";
import {
  kirimResetPasswordAction,
  type LupaSandiActionState,
} from "../actions";

interface FormLupaSandiProps {
  initialPesan?: string;
}

function SesiHabisBanner({ initialPesan }: { initialPesan?: string }) {
  const searchParams = useSearchParams();
  const pesan = initialPesan ?? searchParams.get("pesan") ?? undefined;
  if (pesan !== "sesi_habis") return null;

  return (
    <div
      role="alert"
      className="p-3.5 bg-warning-bg border border-warning/30 rounded-lg text-xs text-ink flex items-start gap-2"
    >
      <AlertCircle size={16} className="text-warning shrink-0 mt-0.5" aria-hidden />
      <span>
        Tautan pemulihan kata sandi tidak valid atau telah kedaluwarsa. Silakan masukkan email Anda untuk meminta tautan baru.
      </span>
    </div>
  );
}

export function FormLupaSandi({ initialPesan }: FormLupaSandiProps) {
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const [countdown, setCountdown] = useState(0);

  const [state, formAction, isPending] = useActionState<
    LupaSandiActionState,
    FormData
  >(
    async (prev: LupaSandiActionState, formData: FormData) => {
      try {
        return await kirimResetPasswordAction(prev, formData);
      } finally {
        setResetKey((k) => k + 1);
      }
    },
    {},
  );

  const handleFormAction = (formData: FormData) => {
    setCountdown(60);
    formAction(formData);
  };

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => {
      setCountdown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  const wajibCaptcha = Boolean(getTurnstileSiteKey());
  const tombolNonaktif =
    isPending || countdown > 0 || (wajibCaptcha && !captchaToken);

  return (
    <div className="space-y-4">
      <Suspense fallback={null}>
        <SesiHabisBanner initialPesan={initialPesan} />
      </Suspense>

      {state.success && (
        <div
          role="status"
          className="p-3.5 bg-success-bg border border-success/30 rounded-lg text-sm text-success flex items-start gap-2.5"
        >
          <CheckCircle2 size={18} className="shrink-0 mt-0.5" aria-hidden />
          <div>
            <p className="font-semibold">Tautan Terkirim</p>
            <p className="text-xs text-ink-2 mt-0.5">{state.message}</p>
          </div>
        </div>
      )}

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

      <form action={handleFormAction} className="space-y-4">
        <FormField
          id="email"
          name="email"
          type="email"
          label="Email Akun"
          placeholder="nama@contoh.com"
          autoComplete="email"
          required
          error={state.fieldErrors?.email?.[0]}
        />

        <TurnstileWidget
          token={captchaToken}
          onTokenChange={setCaptchaToken}
          resetKey={resetKey}
        />

        <Button
          type="submit"
          variant="primary"
          fullWidth
          disabled={tombolNonaktif}
          className="min-h-12"
        >
          {isPending
            ? "Mengirim Tautan..."
            : countdown > 0
              ? `Kirim Ulang (${countdown}s)`
              : "Kirim Tautan Pemulihan"}
        </Button>
      </form>

      <div className="pt-2 text-center">
        <Link
          href="/masuk"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-800 transition-colors py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded"
        >
          <ArrowLeft size={14} aria-hidden />
          <span>Kembali ke Halaman Masuk</span>
        </Link>
      </div>
    </div>
  );
}
