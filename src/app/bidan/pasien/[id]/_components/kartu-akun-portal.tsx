"use client";

import React, { useState } from "react";
import {
  KeyRound,
  Link as LinkIcon,
  Trash2,
  Unlink,
  UserCheck,
  UserX,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { samarkanEmail } from "@/lib/format";
import { DialogTautkanAkun } from "@/components/patient/dialog-tautkan-akun";
import { DialogLepasTautan } from "@/components/patient/dialog-lepas-tautan";
import { DialogHapusAkun } from "@/components/patient/dialog-hapus-akun";

interface KartuAkunPortalProps {
  patientId: string;
  patientNama: string;
  userId?: string | null;
  profile?: {
    id: string;
    email: string;
    patients: Array<{ id: string }>;
  } | null;
}

export function KartuAkunPortal({
  patientId,
  patientNama,
  userId,
  profile,
}: KartuAkunPortalProps) {
  const [isTautkanOpen, setIsTautkanOpen] = useState(false);
  const [isPutuskanOpen, setIsPutuskanOpen] = useState(false);
  const [isHapusOpen, setIsHapusOpen] = useState(false);

  const isTertaut = Boolean(userId) && Boolean(profile);
  const emailTersamarkan = samarkanEmail(profile?.email);
  const totalPasienTertaut = profile?.patients?.length ?? (isTertaut ? 1 : 0);
  const pasienLainCount = Math.max(0, totalPasienTertaut - 1);

  return (
    <div className="bg-card border border-line rounded-lg p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-line">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
            <KeyRound size={18} aria-hidden />
          </div>
          <div>
            <h3 className="text-base font-semibold text-ink">Akun Portal</h3>
            <p className="text-xs text-ink-2 mt-0.5">
              Status tautan akun login portal pasien dan pengelolaan akses
            </p>
          </div>
        </div>

        <div>
          {isTertaut ? (
            <Badge variant="success" icon={<UserCheck size={12} />}>
              Tertaut
            </Badge>
          ) : (
            <Badge variant="neutral" icon={<UserX size={12} />}>
              Tidak tertaut
            </Badge>
          )}
        </div>
      </div>

      {isTertaut ? (
        <div className="space-y-4">
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-xs font-medium text-ink-2">
                Email Akun (Tersamarkan)
              </dt>
              <dd className="font-semibold text-ink mt-0.5 break-all">
                {emailTersamarkan}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-medium text-ink-2">
                Pasien Lain pada Akun Ini
              </dt>
              <dd className="font-semibold text-ink mt-0.5 tabular-nums">
                {pasienLainCount === 0
                  ? "Tidak ada pasien lain (0 pasien lain)"
                  : `${pasienLainCount} pasien lain tertaut`}
              </dd>
            </div>
          </dl>

          <div className="pt-3 border-t border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-ink-2">
              Memutus tautan atau menghapus akun login tidak pernah menghapus
              rekam medis pasien.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setIsPutuskanOpen(true)}
                className="inline-flex items-center justify-center gap-2 min-h-12 px-4 text-xs font-semibold rounded-xl border border-line bg-card text-ink hover:bg-sunken transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 cursor-pointer"
              >
                <Unlink size={15} aria-hidden />
                <span>Putuskan tautan</span>
              </button>

              <button
                type="button"
                onClick={() => setIsHapusOpen(true)}
                className="inline-flex items-center justify-center gap-2 min-h-12 px-4 text-xs font-semibold rounded-xl border border-danger/30 bg-danger-bg text-danger hover:bg-danger hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger cursor-pointer"
              >
                <Trash2 size={15} aria-hidden />
                <span>Hapus akun login</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-xs text-ink-2">
            Pasien ini belum tertaut ke akun portal pengguna mana pun.
          </p>
          <button
            type="button"
            onClick={() => setIsTautkanOpen(true)}
            className="inline-flex items-center justify-center gap-2 min-h-12 px-4 text-xs font-semibold rounded-xl bg-teal-700 text-white hover:bg-teal-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 shrink-0 cursor-pointer"
          >
            <LinkIcon size={15} aria-hidden />
            <span>Tautkan akun</span>
          </button>
        </div>
      )}

      <DialogTautkanAkun
        isOpen={isTautkanOpen}
        onClose={() => setIsTautkanOpen(false)}
        patientId={patientId}
        patientNama={patientNama}
      />

      <DialogLepasTautan
        isOpen={isPutuskanOpen}
        onClose={() => setIsPutuskanOpen(false)}
        patientId={patientId}
        patientNama={patientNama}
      />

      <DialogHapusAkun
        isOpen={isHapusOpen}
        onClose={() => setIsHapusOpen(false)}
        patientId={patientId}
        patientNama={patientNama}
        emailTersamarkan={emailTersamarkan}
        totalPasienTertaut={totalPasienTertaut}
      />
    </div>
  );
}

