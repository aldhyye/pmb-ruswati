"use client";

import { useActionState } from "react";
import { CheckCircle2, AlertCircle, Info } from "lucide-react";
import { FormField } from "@/components/ui/FormField";
import { Button } from "@/components/ui/Button";
import { formatTanggal, formatNomorRm } from "@/lib/format";
import {
  updateKontakPasienAction,
  type ProfilActionState,
} from "../actions";
import type { Patient } from "@/generated/prisma/client";

interface ProfilKontakFormProps {
  patient: Patient;
  email: string;
}

export function ProfilKontakForm({ patient, email }: ProfilKontakFormProps) {
  const [state, formAction, isPending] = useActionState<
    ProfilActionState,
    FormData
  >(updateKontakPasienAction, {});

  return (
    <div className="space-y-6">
      {/* Kartu Identitas Baca-Saja */}
      <div className="bg-card border border-line rounded-xl p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-semibold text-ink pb-2 border-b border-line">
          Identitas Pasien
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <span className="text-xs text-ink-2">Nomor Rekam Medis (No. RM)</span>
            <p className="text-base font-semibold text-teal-800 tabular-nums mt-0.5">
              {formatNomorRm(patient.rmSeq)}
            </p>
          </div>

          <div>
            <span className="text-xs text-ink-2">Nama Lengkap</span>
            <p className="text-sm font-semibold text-ink mt-0.5">
              {patient.nama}
            </p>
          </div>

          <div>
            <span className="text-xs text-ink-2">Tanggal Lahir</span>
            <p className="text-sm font-semibold text-ink tabular-nums mt-0.5">
              {formatTanggal(patient.tanggalLahir)}
            </p>
          </div>

          <div>
            <span className="text-xs text-ink-2">Jenis Kelamin</span>
            <p className="text-sm font-semibold text-ink mt-0.5">
              {patient.jenisKelamin === "PEREMPUAN" ? "Perempuan" : "Laki-laki"}
            </p>
          </div>

          <div className="sm:col-span-2">
            <span className="text-xs text-ink-2">Email Akun</span>
            <p className="text-sm font-semibold text-ink break-all mt-0.5">
              {email}
            </p>
          </div>
        </div>

        <div className="p-3 bg-sunken rounded-lg flex items-start gap-2.5 text-xs text-ink-2">
          <Info size={16} className="text-teal-700 shrink-0 mt-0.5" aria-hidden />
          <span>
            Untuk mengubah nama atau tanggal lahir, hubungi bidan saat kunjungan berikutnya.
          </span>
        </div>
      </div>

      {/* Formulir Ubah Kontak */}
      <div className="bg-card border border-line rounded-xl p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-semibold text-ink pb-2 border-b border-line">
          Kontak yang Dapat Diubah
        </h2>

        {state.success && (
          <div
            role="status"
            className="p-3.5 bg-success-bg border border-success/30 rounded-lg text-success text-sm flex items-center gap-2"
          >
            <CheckCircle2 size={18} aria-hidden />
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
            label="Nomor Telepon / WhatsApp"
            name="telepon"
            id="telepon"
            type="tel"
            defaultValue={patient.telepon || ""}
            placeholder="Contoh: 081234567890"
            error={state.fieldErrors?.telepon?.[0]}
          />

          <FormField
            label="Alamat Domisili"
            name="alamat"
            id="alamat"
            required
            defaultValue={patient.alamat}
            placeholder="Alamat lengkap tempat tinggal"
            error={state.fieldErrors?.alamat?.[0]}
          />

          <div className="pt-2">
            <Button
              type="submit"
              variant="primary"
              disabled={isPending}
            >
              {isPending ? "Menyimpan..." : "Simpan Perubahan Kontak"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
