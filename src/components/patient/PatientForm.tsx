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
import { hitungUsiaTahun } from "@/lib/format";
import { AlertCircle, ArrowLeft } from "lucide-react";
import { DuplicatePatientAlert } from "./DuplicatePatientAlert";
import { PatientFormFields } from "./PatientFormFields";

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
        <DuplicatePatientAlert
          duplicateWarning={serverState.duplicateWarning}
          konfirmasiDuplikat={konfirmasiDuplikat}
          onKonfirmasiChange={setKonfirmasiDuplikat}
        />
      )}

      {/* Formulir */}
      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="bg-card border border-line rounded-lg p-5 sm:p-6 space-y-5 scroll-pb-28 pb-4"
      >
        <PatientFormFields
          register={register}
          errors={errors}
          serverFieldErrors={serverState.fieldErrors}
          isUnderFive={isUnderFive}
        />

        {/* Tombol Simpan (Menempel di Bawah pada Mobile di dalam kontainer form) */}
        <div className="pt-4 border-t border-line sticky bottom-0 sm:static bg-card sm:bg-transparent -mx-5 px-5 sm:mx-0 sm:px-0 py-3 sm:py-0 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:pb-0 z-10">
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
