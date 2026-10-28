"use client";

import React, { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Users, UserPlus, CheckCircle2, UserCheck, Shield } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { formatTanggal } from "@/lib/format";
import { hitungUsia, formatUsia } from "@/lib/usia";
import { gantiPasienAktifAction } from "@/app/pasien/actions";
import { FormTambahAnggota } from "./form-tambah-anggota";

export interface AnggotaKeluargaItem {
  id: string;
  nama: string;
  tanggalLahir: Date;
  jenisKelamin: string;
  alamat: string;
  telepon: string | null;
  namaOrangTua: string | null;
  aktif: boolean;
}

interface DaftarKeluargaViewProps {
  patients: AnggotaKeluargaItem[];
  activePatientId?: string;
}

export function DaftarKeluargaView({
  patients,
  activePatientId,
}: DaftarKeluargaViewProps) {
  const searchParams = useSearchParams();
  const [showTambah, setShowTambah] = useState(searchParams?.get("tambah") === "1");

  const activeId =
    activePatientId && patients.some((p) => p.id === activePatientId)
      ? activePatientId
      : patients[0]?.id;

  const batasMaksimal = patients.length >= 6;
  const defaultAlamat = patients[0]?.alamat || "";

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink leading-tight flex items-center gap-2">
            <Users size={22} className="text-teal-700" aria-hidden />
            Anggota Keluarga
          </h1>
          <p className="text-sm text-ink-2 mt-0.5">
            Kelola data rekam medis keluarga dalam satu akun (maksimal 6 orang).
          </p>
        </div>

        {!showTambah && !batasMaksimal && (
          <Button
            type="button"
            variant="primary"
            onClick={() => setShowTambah(true)}
            className="min-h-11 px-4"
          >
            <UserPlus size={16} aria-hidden />
            <span>Tambah Anggota</span>
          </Button>
        )}
      </div>

      {batasMaksimal && (
        <div className="p-3.5 bg-sunken border border-line rounded-xl text-xs text-ink-2 flex items-center gap-2">
          <Shield size={16} className="text-teal-700 shrink-0" aria-hidden />
          <span>
            Batas maksimal 6 anggota keluarga telah tercapai untuk akun ini.
          </span>
        </div>
      )}

      {showTambah && (
        <FormTambahAnggota
          onBatal={() => setShowTambah(false)}
          defaultAlamat={defaultAlamat}
        />
      )}

      <div className="space-y-3">
        {patients.map((pat) => {
          const isActive = pat.id === activeId;
          const usia = hitungUsia(pat.tanggalLahir);

          return (
            <div
              key={pat.id}
              className={`p-4 sm:p-5 bg-card border rounded-xl transition-all ${
                isActive
                  ? "border-teal-700 ring-2 ring-teal-700/20 bg-teal-50/20"
                  : "border-line"
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-base font-semibold text-ink">
                      {pat.nama}
                    </span>
                    {isActive ? (
                      <Badge
                        variant="success"
                        icon={<CheckCircle2 size={12} aria-hidden />}
                      >
                        Pasien Aktif
                      </Badge>
                    ) : (
                      <Badge variant="neutral">
                        {pat.jenisKelamin === "PEREMPUAN"
                          ? "Perempuan"
                          : "Laki-laki"}
                      </Badge>
                    )}
                  </div>

                  <p className="text-xs text-ink-2">
                    Lahir: {formatTanggal(pat.tanggalLahir)} ({formatUsia(usia)})
                  </p>
                  {pat.namaOrangTua && (
                    <p className="text-xs text-ink-2">
                      Orang Tua/Wali: {pat.namaOrangTua}
                    </p>
                  )}
                </div>

                {!isActive && (
                  <form action={gantiPasienAktifAction}>
                    <input type="hidden" name="patientId" value={pat.id} />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-teal-800 bg-white border border-teal-700/30 hover:bg-teal-50 rounded-xl transition-colors min-h-11 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 cursor-pointer"
                    >
                      <UserCheck size={14} aria-hidden />
                      <span>Gunakan Profil Ini</span>
                    </button>
                  </form>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
