import React from "react";
import Link from "next/link";
import { formatTanggal, formatUmur, samarkanEmail } from "@/lib/format";
import { Badge } from "@/components/ui/Badge";
import { PatientStatusButton } from "@/components/patient/PatientStatusButton";
import { Edit3, UserCheck, UserX } from "lucide-react";
import { KartuKeluarga, type AnggotaKeluargaItem } from "./kartu-keluarga";
import { KartuAkunPortal } from "./kartu-akun-portal";

interface PatientIdentityTabProps {
  patient: {
    id: string;
    nama: string;
    jenisKelamin: "PEREMPUAN" | "LAKI_LAKI";
    tanggalLahir: Date | string;
    namaOrangTua?: string | null;
    telepon?: string | null;
    alamat: string;
    userId?: string | null;
    aktif?: boolean;
    createdAt: Date | string;
    profile?: {
      id: string;
      email: string;
      patients: AnggotaKeluargaItem[];
    } | null;
  };
}

export function PatientIdentityTab({ patient }: PatientIdentityTabProps) {
  const hasFamilyAccount =
    Boolean(patient.userId) &&
    Boolean(patient.profile) &&
    (patient.profile?.patients?.length ?? 0) > 0;

  return (
    <div className="space-y-6">
      <div className="bg-card border border-line rounded-lg p-5 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-line">
        <div>
          <h2 className="text-base font-semibold text-ink">
            Identitas Lengkap Pasien
          </h2>
          <p className="text-xs sm:text-sm text-ink-2 mt-0.5">
            Informasi demografi dan administrasi pasien
          </p>
        </div>

        <Link
          href={`/bidan/pasien/${patient.id}/ubah`}
          className="inline-flex items-center gap-1.5 min-h-12 px-4 text-xs font-semibold rounded-md border border-line bg-card text-ink hover:bg-sunken transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700 self-start sm:self-auto"
        >
          <Edit3 size={14} aria-hidden />
          <span>Ubah Data</span>
        </Link>
      </div>

      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 text-sm">
        <div>
          <dt className="text-xs font-medium text-ink-2">Nama Lengkap</dt>
          <dd className="font-semibold text-ink mt-0.5">{patient.nama}</dd>
        </div>

        <div>
          <dt className="text-xs font-medium text-ink-2">Jenis Kelamin</dt>
          <dd className="font-semibold text-ink mt-0.5">
            {patient.jenisKelamin === "PEREMPUAN" ? "Perempuan" : "Laki-laki"}
          </dd>
        </div>

        <div>
          <dt className="text-xs font-medium text-ink-2">Tanggal Lahir</dt>
          <dd className="font-semibold text-ink mt-0.5 tabular-nums">
            {formatTanggal(patient.tanggalLahir)} ({formatUmur(patient.tanggalLahir)})
          </dd>
        </div>

        <div>
          <dt className="text-xs font-medium text-ink-2">Nama Orang Tua / Wali</dt>
          <dd className="font-semibold text-ink mt-0.5">
            {patient.namaOrangTua || "—"}
          </dd>
        </div>

        <div>
          <dt className="text-xs font-medium text-ink-2">Nomor Telepon</dt>
          <dd className="font-semibold text-ink mt-0.5 tabular-nums">
            {patient.telepon || "—"}
          </dd>
        </div>

        <div className="sm:col-span-2">
          <dt className="text-xs font-medium text-ink-2">Alamat Lengkap</dt>
          <dd className="font-medium text-ink mt-0.5 leading-relaxed">
            {patient.alamat}
          </dd>
        </div>

        <div>
          <dt className="text-xs font-medium text-ink-2">Status Akun</dt>
          <dd className="mt-1">
            {patient.userId ? (
              <div className="space-y-1">
                <Badge variant="success" icon={<UserCheck size={12} />}>
                  Akun tertaut
                </Badge>
                {patient.profile?.email && (
                  <p className="text-xs text-ink-2">
                    Email: {samarkanEmail(patient.profile.email)}
                  </p>
                )}
              </div>
            ) : (
              <Badge variant="neutral" icon={<UserX size={12} />}>
                Tanpa akun
              </Badge>
            )}
          </dd>
        </div>

        <div>
          <dt className="text-xs font-medium text-ink-2">Terdaftar Sejak</dt>
          <dd className="font-medium text-ink mt-0.5 tabular-nums">
            {formatTanggal(patient.createdAt)}
          </dd>
        </div>
      </dl>

      {/* Zona Bahaya / Penonaktifan */}
      <div className="pt-6 border-t border-line flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p
            className={`text-xs font-semibold uppercase tracking-wider ${
              patient.aktif === false ? "text-ink-2" : "text-danger"
            }`}
          >
            {patient.aktif === false
              ? "Status: Pasien Nonaktif"
              : "Penonaktifan Pasien"}
          </p>
          <p className="text-xs text-ink-2 mt-0.5">
            {patient.aktif === false
              ? "Pasien ini sedang nonaktif. Aktifkan kembali untuk mencatat kunjungan baru."
              : "Pasien yang dinonaktifkan tidak akan muncul di daftar pencarian aktif."}
          </p>
        </div>

        <PatientStatusButton
          patientId={patient.id}
          patientNama={patient.nama}
          aktif={patient.aktif ?? true}
        />
      </div>
    </div>

      <KartuAkunPortal
        patientId={patient.id}
        patientNama={patient.nama}
        userId={patient.userId}
        profile={patient.profile}
      />

      {hasFamilyAccount && patient.profile && (
        <KartuKeluarga
          currentPatientId={patient.id}
          owner={patient.profile.patients[0]}
          email={samarkanEmail(patient.profile.email)}
          familyMembers={patient.profile.patients}
        />
      )}
    </div>
  );
}
