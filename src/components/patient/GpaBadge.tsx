"use client";

import React, { useState, useRef } from "react";
import { Info } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";
import type { GpaResult } from "@/lib/gpa";

interface GpaBadgeProps {
  gpa: GpaResult;
  className?: string;
}

/**
 * GpaBadge: Menampilkan status GPA (Gravida, Para, Abortus) seperti "G2 P1 A0".
 * Dilengkapi tombol info yang membuka Dialog penjelasan arti G, P, dan A
 * serta keterangan bahwa status ini merupakan perkiraan dari data yang tercatat.
 */
export function GpaBadge({ gpa, className = "" }: GpaBadgeProps) {
  const [isOpen, setIsOpen] = useState(false);
  const infoBtnRef = useRef<HTMLButtonElement>(null);

  return (
    <>
      <span className={`inline-flex items-center gap-1.5 align-middle ${className}`}>
        <span
          className="inline-flex items-center font-semibold text-xs text-teal-800 bg-teal-50 border border-teal-700/30 px-2 py-0.5 rounded-sm tabular-nums"
          aria-label={`Status kehamilan: ${gpa.formatted}`}
        >
          {gpa.formatted}
        </span>
        <button
          ref={infoBtnRef}
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Penjelasan arti status GPA"
          className="p-1 -m-0.5 rounded text-ink-2 hover:text-teal-700 hover:bg-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 inline-flex items-center justify-center transition-colors"
          title="Klik untuk melihat penjelasan status GPA"
        >
          <Info size={14} aria-hidden />
        </button>
      </span>

      <Dialog
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title="Arti Status GPA (Obstetri)"
        description="Ringkasan riwayat kehamilan dan persalinan pasien"
        triggerRef={infoBtnRef}
      >
        <div className="space-y-4 text-xs sm:text-sm text-ink">
          <div className="p-3 bg-sunken rounded-md space-y-2.5 border border-line">
            <p>
              <strong className="text-teal-800 font-semibold tabular-nums">G (Gravida):</strong>{" "}
              Jumlah total kehamilan yang dialami pasien, termasuk kehamilan yang sedang berlangsung saat ini.
            </p>
            <p>
              <strong className="text-teal-800 font-semibold tabular-nums">P (Para / Paritas):</strong>{" "}
              Jumlah persalinan terdahulu (baik lahir hidup maupun lahir mati). Kehamilan kembar dihitung sebagai satu persalinan.
            </p>
            <p>
              <strong className="text-teal-800 font-semibold tabular-nums">A (Abortus):</strong>{" "}
              Jumlah kehamilan yang berakhir dengan keguguran (usia gestasi di bawah 20 minggu).
            </p>
          </div>

          <div className="p-2.5 bg-paper rounded border border-line text-xs text-ink-2">
            <strong>Catatan:</strong> Ringkasan GPA ini merupakan perkiraan klinis yang dihitung secara otomatis berdasarkan data riwayat kehamilan dan kunjungan ANC yang tercatat pada sistem.
          </div>

          <div className="pt-2 flex justify-end">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsOpen(false)}
            >
              Mengerti
            </Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
