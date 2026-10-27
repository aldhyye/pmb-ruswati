import React from "react";
import type { UseFormRegister, FieldErrors } from "react-hook-form";
import type { PatientInput } from "@/lib/validation/patient";
import { FormField } from "@/components/ui/FormField";
import { DateField } from "@/components/DateField";

interface PatientFormFieldsProps {
  register: UseFormRegister<PatientInput>;
  errors: FieldErrors<PatientInput>;
  serverFieldErrors?: Record<string, string[]>;
  isUnderFive: boolean;
}

export function PatientFormFields({
  register,
  errors,
  serverFieldErrors,
  isUnderFive,
}: PatientFormFieldsProps) {
  return (
    <>
      {/* Nama Lengkap */}
      <FormField
        id="patient-nama"
        label="Nama Lengkap"
        placeholder="Nama sesuai KTP/identitas"
        autoComplete="name"
        error={errors.nama?.message || serverFieldErrors?.nama?.[0]}
        {...register("nama")}
      />

      {/* Tanggal Lahir */}
      <DateField
        id="patient-tanggalLahir"
        label="Tanggal Lahir"
        error={errors.tanggalLahir?.message || serverFieldErrors?.tanggalLahir?.[0]}
        {...register("tanggalLahir")}
      />

      {/* Nama Orang Tua atau Wali */}
      <FormField
        id="patient-namaOrangTua"
        label={
          isUnderFive
            ? "Nama orang tua atau wali (Wajib untuk balita)"
            : "Nama orang tua atau wali (Opsional)"
        }
        placeholder="Nama ayah, ibu, atau wali pasien"
        error={errors.namaOrangTua?.message || serverFieldErrors?.namaOrangTua?.[0]}
        {...register("namaOrangTua")}
      />

      {/* Jenis Kelamin */}
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="patient-jenisKelamin"
          className="text-sm font-medium text-ink leading-tight"
        >
          Jenis Kelamin
        </label>
        <select
          id="patient-jenisKelamin"
          aria-invalid={!!errors.jenisKelamin}
          className="w-full min-h-12 px-3 py-2 text-sm text-ink bg-white border border-line rounded-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700 focus-visible:ring-offset-2 transition-colors cursor-pointer"
          {...register("jenisKelamin")}
        >
          <option value="PEREMPUAN">Perempuan</option>
          <option value="LAKI_LAKI">Laki-laki</option>
        </select>
        {errors.jenisKelamin && (
          <p className="text-xs text-danger leading-tight">
            {errors.jenisKelamin.message}
          </p>
        )}
      </div>

      {/* Alamat */}
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="patient-alamat"
          className="text-sm font-medium text-ink leading-tight"
        >
          Alamat Tinggal
        </label>
        <textarea
          id="patient-alamat"
          rows={3}
          placeholder="Alamat lengkap tempat tinggal"
          aria-invalid={!!errors.alamat}
          className="w-full px-3 py-2 text-sm text-ink bg-white border border-line rounded-sm placeholder:text-line-strong focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700 focus-visible:ring-offset-2 transition-colors"
          {...register("alamat")}
        />
        {errors.alamat && (
          <p className="text-xs text-danger leading-tight">
            {errors.alamat.message}
          </p>
        )}
      </div>

      {/* Telepon (Opsional) */}
      <FormField
        id="patient-telepon"
        label="Nomor Telepon / WhatsApp (Opsional)"
        type="tel"
        placeholder="Contoh: 081234567890"
        autoComplete="tel"
        error={errors.telepon?.message || serverFieldErrors?.telepon?.[0]}
        {...register("telepon")}
      />
    </>
  );
}
