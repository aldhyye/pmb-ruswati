"use client";

import { useState } from "react";
import { UserX, UserCheck } from "lucide-react";
import { DialogStatusPasien } from "./dialog-status-pasien";

interface PatientStatusButtonProps {
  patientId: string;
  patientNama: string;
  aktif?: boolean;
}

export function PatientStatusButton({
  patientId,
  patientNama,
  aktif = true,
}: PatientStatusButtonProps) {
  const [dialogType, setDialogType] = useState<"nonaktif" | "aktif" | null>(null);

  return (
    <>
      {aktif ? (
        <button
          type="button"
          id="status-pasien-btn"
          onClick={() => setDialogType("nonaktif")}
          className="inline-flex items-center gap-2 min-h-12 px-4 text-xs sm:text-sm font-medium rounded-md border border-line text-danger hover:bg-danger-bg transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700 cursor-pointer"
        >
          <UserX size={16} aria-hidden />
          <span>Nonaktifkan pasien</span>
        </button>
      ) : (
        <button
          type="button"
          id="status-pasien-btn"
          onClick={() => setDialogType("aktif")}
          className="inline-flex items-center gap-2 min-h-12 px-4 text-xs sm:text-sm font-medium rounded-md bg-teal-700 text-white hover:bg-teal-800 transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700 cursor-pointer"
        >
          <UserCheck size={16} aria-hidden />
          <span>Aktifkan kembali</span>
        </button>
      )}

      <DialogStatusPasien
        type={dialogType}
        onClose={() => setDialogType(null)}
        patientId={patientId}
        patientNama={patientNama}
      />
    </>
  );
}
