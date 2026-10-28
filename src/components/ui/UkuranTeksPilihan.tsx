"use client";

import { useId, useSyncExternalStore } from "react";
import { Check } from "lucide-react";
import { OPSI_UKURAN_TEKS, type UkuranTeks } from "@/lib/ukuran-teks";
import {
  PERISTIWA_UKURAN_TEKS,
  terapkanUkuranTeks,
  ukuranTeksSaatIni,
} from "@/lib/ukuran-teks-klien";

function berlangganan(callback: () => void) {
  window.addEventListener(PERISTIWA_UKURAN_TEKS, callback);
  return () => window.removeEventListener(PERISTIWA_UKURAN_TEKS, callback);
}

const snapshotServer = (): UkuranTeks => "normal";

interface UkuranTeksPilihanProps {
  /** Tampilan rapat untuk sidebar / menu sempit. */
  ringkas?: boolean;
  className?: string;
}

/**
 * Pilihan "Ukuran teks: Normal / Besar" (kelompok radio asli, mudah dipakai keyboard).
 * Nilai awal dibaca dari atribut <html> yang sudah dipasang server, jadi tidak berkedip.
 */
export function UkuranTeksPilihan({
  ringkas = false,
  className = "",
}: UkuranTeksPilihanProps) {
  const nama = useId();
  const aktif = useSyncExternalStore(berlangganan, ukuranTeksSaatIni, snapshotServer);

  return (
    <fieldset className={`min-w-0 ${className}`}>
      <legend
        className={`font-medium text-ink mb-1.5 ${ringkas ? "text-xs" : "text-sm"}`}
      >
        Ukuran teks
      </legend>
      <div className="grid grid-cols-2 gap-2">
        {OPSI_UKURAN_TEKS.map((opsi) => {
          const terpilih = aktif === opsi.nilai;
          return (
            <label
              key={opsi.nilai}
              className={`relative flex items-center justify-center gap-1.5 min-h-12 px-3 rounded-md border cursor-pointer select-none transition-colors has-focus-visible:ring-[3px] has-focus-visible:ring-teal-700 has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-white ${
                terpilih
                  ? "bg-teal-50 border-teal-700 text-teal-800 font-semibold"
                  : "bg-white border-line text-ink hover:bg-sunken"
              } ${ringkas ? "text-xs" : "text-sm"}`}
            >
              <input
                type="radio"
                name={nama}
                value={opsi.nilai}
                checked={terpilih}
                onChange={() => terapkanUkuranTeks(opsi.nilai)}
                className="sr-only"
              />
              {terpilih && <Check size={14} aria-hidden />}
              <span className={opsi.nilai === "besar" ? "text-base" : undefined}>
                {opsi.label}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
