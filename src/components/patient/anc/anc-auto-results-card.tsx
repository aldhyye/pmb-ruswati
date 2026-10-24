import React from "react";
import { Badge } from "@/components/ui/Badge";
import { CheckCircle2, AlertCircle, AlertTriangle } from "lucide-react";
import type { UsiaKehamilan } from "@/lib/pregnancy";

export interface CalculatedResults {
  hplDate: Date;
  usia: UsiaKehamilan;
  hplText: string;
  usiaText: string;
}

export interface DebouncedResults {
  calculatedResults: CalculatedResults | null;
  liveImt: number | null;
  liveKategori: string | null;
  liveRisikoKek: boolean;
}

interface AncAutoResultsCardProps {
  debouncedResults: DebouncedResults;
}

export function AncAutoResultsCard({ debouncedResults }: AncAutoResultsCardProps) {
  const hasResults =
    debouncedResults.calculatedResults ||
    (debouncedResults.liveImt !== null && debouncedResults.liveKategori !== null) ||
    debouncedResults.liveRisikoKek;

  if (!hasResults) {
    return (
      <p className="text-xs text-ink-2 py-1">
        Hasil otomatis akan muncul setelah HPHT dan pemeriksaan diisi.
      </p>
    );
  }

  return (
    <div
      role="region"
      aria-live="polite"
      aria-label="Hasil otomatis pemeriksaan fisik dan kehamilan"
      className="p-4 rounded-xl border border-line bg-sunken space-y-3"
    >
      <div className="flex items-center justify-between border-b border-line pb-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-ink">
          Hasil Otomatis
        </h3>
        <span className="text-[11px] text-ink-2">Dihitung otomatis</span>
      </div>

      <div className="space-y-2.5 text-xs">
        {/* Usia Kehamilan */}
        {debouncedResults.calculatedResults && (
          <div className="flex items-center justify-between">
            <span className="text-ink-2">Usia kehamilan</span>
            <span className="font-semibold text-teal-700 tabular-nums">
              {debouncedResults.calculatedResults.usiaText}
            </span>
          </div>
        )}

        {/* HPL */}
        {debouncedResults.calculatedResults && (
          <div className="flex items-center justify-between border-t border-line/60 pt-2">
            <span className="text-ink-2">Hari Perkiraan Lahir (HPL)</span>
            <span className="font-semibold text-ink tabular-nums">
              {debouncedResults.calculatedResults.hplText}
            </span>
          </div>
        )}

        {/* IMT & Kategori */}
        {debouncedResults.liveImt !== null && debouncedResults.liveKategori !== null && (
          <div className="flex items-center justify-between border-t border-line/60 pt-2">
            <div>
              <span className="text-ink-2">Indeks Massa Tubuh (IMT)</span>
              <p className="text-[10px] text-ink-2">Kategori saat kunjungan</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-ink tabular-nums">
                {debouncedResults.liveImt.toString().replace(".", ",")} kg/m²
              </span>
              <Badge
                variant={debouncedResults.liveKategori === "Normal" ? "success" : "warning"}
                icon={
                  debouncedResults.liveKategori === "Normal" ? (
                    <CheckCircle2 size={12} />
                  ) : (
                    <AlertCircle size={12} />
                  )
                }
              >
                {debouncedResults.liveKategori}
              </Badge>
            </div>
          </div>
        )}

        {/* Diagnosis Risiko KEK (HANYA bila LILA < 23,5) */}
        {debouncedResults.liveRisikoKek && (
          <div className="flex items-center justify-between border-t border-line/60 pt-2 text-warning">
            <span className="font-medium">Diagnosis</span>
            <Badge variant="warning" icon={<AlertTriangle size={12} />}>
              Risiko KEK (LILA &lt; 23,5 cm)
            </Badge>
          </div>
        )}
      </div>
    </div>
  );
}
