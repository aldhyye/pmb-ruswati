"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { toggleMedicineActiveAction } from "../actions";
import { ExternalLink } from "lucide-react";

interface ObatConflictAlertProps {
  conflictState: {
    conflict: "AKTIF" | "NONAKTIF";
    medicineId: string;
    nama: string;
  };
  onClose: () => void;
}

export function ObatConflictAlert({
  conflictState,
  onClose,
}: ObatConflictAlertProps) {
  const router = useRouter();
  const [isReactivating, setIsReactivating] = useState(false);

  const handleReactivate = async () => {
    setIsReactivating(true);
    await toggleMedicineActiveAction(conflictState.medicineId, true);
    setIsReactivating(false);
    onClose();
    router.push(`/bidan/obat/${conflictState.medicineId}`);
  };

  return (
    <div
      role="alert"
      className="p-3.5 rounded-lg border border-warning/40 bg-warning-bg space-y-2 text-xs sm:text-sm text-ink"
    >
      {conflictState.conflict === "NONAKTIF" ? (
        <div>
          <p className="font-semibold text-warning">
            Obat &apos;{conflictState.nama}&apos; pernah dibuat dan sedang nonaktif.
          </p>
          <p className="text-xs text-ink-2 mt-1">
            Data obat, riwayat rekam medis, dan stok tetap tersimpan. Anda dapat mengaktifkannya kembali.
          </p>
          <div className="pt-2">
            <Button
              type="button"
              variant="primary"
              className="min-h-11 h-10 px-4 text-xs sm:text-sm"
              disabled={isReactivating}
              onClick={handleReactivate}
            >
              {isReactivating ? "Mengaktifkan..." : "Aktifkan kembali"}
            </Button>
          </div>
        </div>
      ) : (
        <div>
          <p className="font-semibold text-warning">
            Obat &apos;{conflictState.nama}&apos; sudah ada.
          </p>
          <div className="pt-1.5">
            <Link
              href={`/bidan/obat/${conflictState.medicineId}`}
              className="text-xs font-semibold text-teal-700 hover:text-teal-800 underline inline-flex items-center gap-1"
              onClick={onClose}
            >
              <span>Buka obat tersebut</span>
              <ExternalLink size={12} aria-hidden />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
