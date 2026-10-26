"use client";

import React, { useState } from "react";
import { useActionState } from "react";
import { UserPlus, AlertCircle, X } from "lucide-react";
import { FormField } from "@/components/ui/FormField";
import { Button } from "@/components/ui/Button";
import { getTodayJakartaYmd } from "@/lib/pregnancy";
import {
  tambahAnggotaKeluargaAction,
  type TambahAnggotaActionState,
} from "../actions";

interface FormTambahAnggotaProps {
  onBatal: () => void;
  defaultAlamat?: string;
}

export function FormTambahAnggota({
  onBatal,
  defaultAlamat = "",
}: FormTambahAnggotaProps) {
  const [tanggalLahir, setTanggalLahir] = useState("");
  const [state, formAction, isPending] = useActionState<
    TambahAnggotaActionState,
    FormData
  >(tambahAnggotaKeluargaAction, {});

  // Cek balita (< 5 tahun) untuk mewajibkan namaOrangTua
  const isBalita = (() => {
    if (!tanggalLahir) return false;
    const today = getTodayJakartaYmd();
    const [tY, tM, tD] = today.split("-").map(Number);
    const [bY, bM, bD] = tanggalLahir.split("-").map(Number);
    let umur = tY - bY;
    if (tM < bM || (tM === bM && tD < bD)) umur -= 1;
    return umur < 5;
  })();

  if (state.success) {
    onBatal();
  }

  return (
    <div className="bg-card border border-teal-700/30 rounded-xl p-5 space-y-4 shadow-sm">
      <div className="flex items-center justify-between border-b border-line pb-3">
        <div className="flex items-center gap-2">
          <UserPlus size={18} className="text-teal-700" aria-hidden />
          <h2 className="text-base font-semibold text-ink">
            Tambah Anggota Keluarga
          </h2>
        </div>
        <button
          type="button"
          onClick={onBatal}
          aria-label="Tutup formulir"
          className="p-1 rounded-lg text-ink-2 hover:bg-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
        >
          <X size={18} aria-hidden />
        </button>
      </div>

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

      <form action={formAction} className="space-y-4">
        <FormField
          id="nama"
          name="nama"
          label="Nama Lengkap"
          placeholder="Nama anggota keluarga"
          required
          error={state.fieldErrors?.nama?.[0]}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField
            id="tanggalLahir"
            name="tanggalLahir"
            type="date"
            label="Tanggal Lahir"
            required
            max={getTodayJakartaYmd()}
            value={tanggalLahir}
            onChange={(e) => setTanggalLahir(e.target.value)}
            error={state.fieldErrors?.tanggalLahir?.[0]}
          />

          <div className="space-y-1.5">
            <label
              htmlFor="jenisKelamin"
              className="text-sm font-medium text-ink block"
            >
              Jenis Kelamin <span className="text-danger">*</span>
            </label>
            <select
              id="jenisKelamin"
              name="jenisKelamin"
              required
              defaultValue=""
              className="w-full px-3 py-2 text-sm text-ink bg-card border border-line rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-11"
            >
              <option value="" disabled>
                -- Pilih jenis kelamin --
              </option>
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField
            id="nik"
            name="nik"
            label="NIK (Opsional)"
            placeholder="16 digit angka"
            maxLength={16}
            error={state.fieldErrors?.nik?.[0]}
          />

          <FormField
            id="telepon"
            name="telepon"
            type="tel"
            label="Nomor Telepon/HP (Opsional)"
            placeholder="Contoh: 081234567890"
            error={state.fieldErrors?.telepon?.[0]}
          />
        </div>

        {isBalita && (
          <FormField
            id="namaOrangTua"
            name="namaOrangTua"
            label="Nama Orang Tua / Wali"
            placeholder="Nama ayah atau ibu"
            required
            error={state.fieldErrors?.namaOrangTua?.[0]}
          />
        )}

        <FormField
          id="alamat"
          name="alamat"
          label="Alamat Tempat Tinggal"
          placeholder="Alamat lengkap domisili"
          defaultValue={defaultAlamat}
          required
          error={state.fieldErrors?.alamat?.[0]}
        />

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onBatal}
            className="px-4 py-2 text-sm font-medium text-ink-2 hover:bg-sunken rounded-xl transition-colors min-h-11 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 cursor-pointer"
          >
            Batal
          </button>
          <Button
            type="submit"
            variant="primary"
            disabled={isPending}
            className="min-h-11 px-5"
          >
            {isPending ? "Menyimpan..." : "Simpan Anggota"}
          </Button>
        </div>
      </form>
    </div>
  );
}
