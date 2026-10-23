"use client";

import { useTransition, useState } from "react";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { patientSchema, type PatientInput } from "@/lib/validation/patient";
import {
  tambahPasienAction,
  ubahPasienAction,
  type PatientActionState,
} from "@/app/bidan/pasien/actions";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { formatRm, hitungUsiaTahun } from "@/lib/format";
import { AlertTriangle, AlertCircle, ArrowLeft, ExternalLink } from "lucide-react";

interface PatientFormProps {
  initialData?: {
    id: string;
    nama: string;
    tanggalLahir: string; // YYYY-MM-DD
    jenisKelamin: "PEREMPUAN" | "LAKI_LAKI";
    alamat: string;
    telepon?: string | null;
    namaOrangTua?: string | null;
  };
  defaultNama?: string;
  isEdit?: boolean;
}

export function PatientForm({
  initialData,
  defaultNama = "",
  isEdit = false,
}: PatientFormProps) {
  const [isPending, startTransition] = useTransition();
  const [serverState, setServerState] = useState<PatientActionState>({});
  const [konfirmasiDuplikat, setKonfirmasiDuplikat] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<PatientInput>({
    resolver: zodResolver(patientSchema),
    defaultValues: initialData
      ? {
          nama: initialData.nama,
          tanggalLahir: initialData.tanggalLahir,
          jenisKelamin: initialData.jenisKelamin,
          alamat: initialData.alamat,
          telepon: initialData.telepon || "",
          namaOrangTua: initialData.namaOrangTua || "",
          konfirmasiDuplikat: false,
        }
      : {
          nama: defaultNama,
          tanggalLahir: "",
          jenisKelamin: "PEREMPUAN",
          alamat: "",
          telepon: "",
          namaOrangTua: "",
          konfirmasiDuplikat: false,
        },
  });

  const watchedTanggalLahir = useWatch({ control, name: "tanggalLahir" });
  const isUnderFive = (() => {
    if (!watchedTanggalLahir) return false;
    const age = hitungUsiaTahun(watchedTanggalLahir);
    return age >= 0 && age < 5;
  })();

  const onSubmit = (data: PatientInput) => {
    startTransition(async () => {
      const formData = new FormData();
      formData.set("nama", data.nama);
      formData.set("tanggalLahir", data.tanggalLahir);
      formData.set("jenisKelamin", data.jenisKelamin);
      formData.set("alamat", data.alamat);
      if (data.telepon) formData.set("telepon", data.telepon);
      if (data.namaOrangTua) formData.set("namaOrangTua", data.namaOrangTua);
      if (konfirmasiDuplikat) formData.set("konfirmasiDuplikat", "true");

      let result: PatientActionState;
      if (isEdit && initialData) {
        result = await ubahPasienAction(initialData.id, {}, formData);
      } else {
        result = await tambahPasienAction({}, formData);
      }

      if (result) {
        setServerState(result);
      }
    });
  };

  // Kumpulkan semua pesan error untuk ringkasan di puncak (role="alert")
  const clientErrorList = Object.values(errors)
    .map((e) => e?.message)
    .filter(Boolean) as string[];
  const allErrors = [
    ...(serverState.errors || []),
    ...clientErrorList,
  ];

  return (
    <div className="max-w-140 mx-auto space-y-6">
      {/* Tautan Kembali */}
      <div>
        <Link
          href={isEdit && initialData ? `/bidan/pasien/${initialData.id}` : "/bidan/pasien"}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-2 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded p-1"
        >
          <ArrowLeft size={16} aria-hidden />
          <span>Kembali</span>
        </Link>
      </div>

      {/* Header Form */}
      <div>
        <h1 className="text-xl sm:text-2xl font-semibold text-ink leading-tight">
          {isEdit ? "Ubah Data Pasien" : "Tambah Pasien Baru"}
        </h1>
        <p className="text-sm text-ink-2 mt-0.5">
          {isEdit
            ? "Perbarui informasi identitas rekam medis pasien"
            : "Masukkan identitas lengkap pasien untuk pembuatan rekam medis baru"}
        </p>
      </div>

      {/* Ringkasan Error di Puncak (role="alert") */}
      {allErrors.length > 0 && (
        <div
          role="alert"
          aria-live="assertive"
          className="p-4 rounded-sm border border-danger bg-danger-bg space-y-1.5"
        >
          <div className="flex items-center gap-2 text-danger font-medium text-sm">
            <AlertCircle size={18} aria-hidden />
            <span>Mohon periksa kembali formulir Anda:</span>
          </div>
          <ul className="list-disc list-inside space-y-1 text-xs text-danger pl-1">
            {allErrors.map((err, idx) => (
              <li key={idx}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Peringatan Duplikat Pasien */}
      {serverState.duplicateWarning && (
        <div
          role="alert"
          className="p-4 rounded-sm border border-warning/40 bg-warning-bg space-y-3"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle size={20} className="text-warning shrink-0 mt-0.5" aria-hidden />
            <div className="space-y-1 text-sm text-ink">
              <p className="font-semibold text-warning">
                Pasien dengan data serupa sudah terdaftar
              </p>
              <p className="text-xs text-ink-2">
                Ditemukan pasien dengan nama dan tanggal lahir yang sama:{" "}
                <span className="font-semibold text-ink">
                  {serverState.duplicateWarning.nama}
                </span>{" "}
                (No. RM:{" "}
                <span className="font-semibold text-teal-700">
                  {formatRm(serverState.duplicateWarning.rmSeq)}
                </span>
                ).
              </p>
              <div>
                <Link
                  href={`/bidan/pasien/${serverState.duplicateWarning.id}`}
                  target="_blank"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800 underline underline-offset-2"
                >
                  <span>Buka data pasien tersebut</span>
                  <ExternalLink size={12} aria-hidden />
                </Link>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-warning/20">
            <label className="flex items-start gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={konfirmasiDuplikat}
                onChange={(e) => setKonfirmasiDuplikat(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded text-teal-700 border-line focus:ring-teal-700"
              />
              <span className="text-xs font-medium text-ink leading-tight">
                Saya mengonfirmasi bahwa ini adalah pasien yang berbeda dan tetap ingin melanjutkan pendaftaran.
              </span>
            </label>
          </div>
        </div>
      )}

      {/* Formulir */}
      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="bg-card border border-line rounded-lg p-5 sm:p-6 space-y-5"
      >
        {/* Nama Lengkap */}
        <FormField
          id="patient-nama"
          label="Nama Lengkap"
          placeholder="Nama sesuai KTP/identitas"
          autoComplete="name"
          error={errors.nama?.message || serverState.fieldErrors?.nama?.[0]}
          {...register("nama")}
        />

        {/* Tanggal Lahir */}
        <FormField
          id="patient-tanggalLahir"
          label="Tanggal Lahir"
          type="date"
          error={errors.tanggalLahir?.message || serverState.fieldErrors?.tanggalLahir?.[0]}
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
          error={errors.namaOrangTua?.message || serverState.fieldErrors?.namaOrangTua?.[0]}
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
          error={errors.telepon?.message || serverState.fieldErrors?.telepon?.[0]}
          {...register("telepon")}
        />

        {/* Tombol Simpan (Menempel di Bawah pada Mobile) */}
        <div className="pt-4 border-t border-line sticky bottom-16 sm:static bg-card sm:bg-transparent -mx-5 px-5 sm:mx-0 sm:px-0 py-3 sm:py-0">
          <Button
            id="patient-submit"
            type="submit"
            variant="primary"
            fullWidth
            disabled={isPending}
            aria-busy={isPending}
          >
            {isPending
              ? "Menyimpan data…"
              : isEdit
              ? "Simpan Perubahan"
              : "Simpan Pasien"}
          </Button>
        </div>
      </form>
    </div>
  );
}
