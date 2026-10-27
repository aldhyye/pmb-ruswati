import React from "react";
import Link from "next/link";
import { Users, Phone, Mail, UserCheck, ChevronRight, UserX } from "lucide-react";
import { formatNomorRm } from "@/lib/nomor-rm";
import { formatUmur } from "@/lib/format";
import { Badge } from "@/components/ui/Badge";

export interface AnggotaKeluargaItem {
  id: string;
  nama: string;
  rmSeq: number;
  tanggalLahir: Date | string;
  telepon?: string | null;
  aktif: boolean;
}

export interface KartuKeluargaProps {
  currentPatientId: string;
  owner: {
    id: string;
    nama: string;
    telepon?: string | null;
  };
  email?: string | null;
  familyMembers: AnggotaKeluargaItem[];
}

export function KartuKeluarga({
  currentPatientId,
  owner,
  email,
  familyMembers,
}: KartuKeluargaProps) {
  const isCurrentPatientOwner = currentPatientId === owner.id;
  const otherMembers = familyMembers.filter((m) => m.id !== currentPatientId);

  return (
    <div className="bg-card border border-line rounded-lg p-5 sm:p-6 space-y-5">
      <div className="flex items-center gap-2.5 pb-4 border-b border-line">
        <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
          <Users size={18} aria-hidden />
        </div>
        <div>
          <h3 className="text-base font-semibold text-ink">
            Keluarga / Penanggung Jawab
          </h3>
          <p className="text-xs text-ink-2 mt-0.5">
            Informasi pemilik akun portal dan anggota keluarga yang tertaut
          </p>
        </div>
      </div>

      {/* Info Pemilik Akun / Penanggung Jawab */}
      <div className="rounded-lg bg-sunken/40 border border-line/60 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-xs font-medium text-ink-2">Pemilik Akun Portal</span>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-sm font-semibold text-ink">{owner.nama}</span>
              {isCurrentPatientOwner ? (
                <Badge variant="success" icon={<UserCheck size={12} />}>
                  Pasien ini
                </Badge>
              ) : (
                <Link
                  href={`/bidan/pasien/${owner.id}`}
                  className="text-xs text-teal-700 hover:text-teal-800 hover:underline inline-flex items-center gap-0.5"
                >
                  <span>Lihat rekam medis</span>
                  <ChevronRight size={12} aria-hidden />
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Kontak yang benar-benar tersimpan */}
        {(owner.telepon || email) && (
          <div className="flex flex-wrap gap-x-6 gap-y-2 pt-2 border-t border-line/50 text-xs">
            {owner.telepon && (
              <div className="flex items-center gap-1.5 text-ink">
                <Phone size={13} className="text-ink-2 shrink-0" aria-hidden />
                <span className="text-ink-2">Telepon:</span>
                <span className="font-medium tabular-nums">{owner.telepon}</span>
              </div>
            )}
            {email && (
              <div className="flex items-center gap-1.5 text-ink">
                <Mail size={13} className="text-ink-2 shrink-0" aria-hidden />
                <span className="text-ink-2">Email:</span>
                <span className="font-medium">{email}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Daftar Anggota Keluarga Lain yang Tertaut */}
      <div className="space-y-3">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-2">
          Anggota Keluarga Lainnya ({otherMembers.length})
        </h4>

        {otherMembers.length === 0 ? (
          <p className="text-xs text-ink-2 italic">
            Belum ada anggota keluarga lain yang tertaut pada akun ini.
          </p>
        ) : (
          <div className="divide-y divide-line border border-line rounded-lg overflow-hidden">
            {otherMembers.map((member) => (
              <Link
                key={member.id}
                href={`/bidan/pasien/${member.id}`}
                className="flex items-center justify-between p-3.5 hover:bg-sunken transition-colors min-h-[48px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
              >
                <div className="min-w-0 pr-3">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-ink hover:text-teal-700 truncate">
                      {member.nama}
                    </span>
                    {!member.aktif && (
                      <Badge variant="neutral" icon={<UserX size={12} />}>
                        Nonaktif
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-ink-2 tabular-nums mt-0.5">
                    <span className="text-teal-700 font-semibold">
                      {formatNomorRm(member.rmSeq)}
                    </span>{" "}
                    • {formatUmur(member.tanggalLahir)}
                    {member.telepon ? ` • Telp: ${member.telepon}` : ""}
                  </p>
                </div>
                <div className="shrink-0 flex items-center gap-1 text-xs text-teal-700 font-medium">
                  <span className="hidden sm:inline">Buka</span>
                  <ChevronRight size={16} aria-hidden />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
