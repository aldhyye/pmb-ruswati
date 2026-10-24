import React from "react";
import { Badge } from "@/components/ui/Badge";
import { CheckCircle2, AlertCircle, AlertTriangle } from "lucide-react";
import type { AncVisitInput } from "@/lib/validation/anc";

interface AncReviewPhysicalProps {
  formValues: Partial<AncVisitInput>;
  liveImt: number | null;
  liveKategori: string | null;
  liveRisikoKek: boolean;
  onEdit: () => void;
}

export function AncReviewPhysical({
  formValues,
  liveImt,
  liveKategori,
  liveRisikoKek,
  onEdit,
}: AncReviewPhysicalProps) {
  return (
    <div className="rounded-xl border border-line bg-card p-4 space-y-2.5">
      <div className="flex items-center justify-between border-b border-line pb-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-ink">
          Pemeriksaan fisik
        </h3>
        <button
          type="button"
          onClick={onEdit}
          className="text-xs font-semibold text-teal-700 hover:underline min-h-8 px-1 cursor-pointer"
        >
          Ubah
        </button>
      </div>
      <dl className="divide-y divide-line/60 text-xs">
        <div className="flex items-center justify-between py-2">
          <dt className="text-ink-2">Tekanan darah</dt>
          <dd className="font-medium text-ink tabular-nums">
            {formValues.sistolik && formValues.diastolik ? (
              `${formValues.sistolik}/${formValues.diastolik} mmHg`
            ) : (
              <span className="text-ink-2">-</span>
            )}
          </dd>
        </div>
        <div className="flex items-center justify-between py-2">
          <dt className="text-ink-2">Berat badan</dt>
          <dd className="font-medium text-ink tabular-nums">
            {formValues.beratBadanKg ? (
              `${formValues.beratBadanKg} kg`
            ) : (
              <span className="text-ink-2">-</span>
            )}
          </dd>
        </div>
        <div className="flex items-center justify-between py-2">
          <dt className="text-ink-2">Tinggi badan</dt>
          <dd className="font-medium text-ink tabular-nums">
            {formValues.tinggiBadanCm ? (
              `${formValues.tinggiBadanCm} cm`
            ) : (
              <span className="text-ink-2">-</span>
            )}
          </dd>
        </div>
        <div className="flex items-center justify-between py-2">
          <dt className="text-ink-2">Lingkar Lengan Atas (LILA)</dt>
          <dd className="font-medium text-ink tabular-nums">
            {formValues.lilaCm ? (
              `${formValues.lilaCm} cm`
            ) : (
              <span className="text-ink-2">-</span>
            )}
          </dd>
        </div>
        <div className="flex items-center justify-between py-2">
          <dt className="text-ink-2">Indeks Massa Tubuh (IMT)</dt>
          <dd>
            {liveImt !== null && liveKategori !== null ? (
              <div className="flex items-center gap-2">
                <span className="tabular-nums font-medium text-ink">
                  {liveImt.toString().replace(".", ",")} kg/m²
                </span>
                <Badge
                  variant={liveKategori === "Normal" ? "success" : "warning"}
                  icon={
                    liveKategori === "Normal" ? (
                      <CheckCircle2 size={12} />
                    ) : (
                      <AlertCircle size={12} />
                    )
                  }
                >
                  {liveKategori}
                </Badge>
              </div>
            ) : (
              <span className="text-ink-2">-</span>
            )}
          </dd>
        </div>
        {liveRisikoKek && (
          <div className="flex items-center justify-between py-2">
            <dt className="text-ink-2 font-medium">Diagnosis</dt>
            <dd>
              <Badge variant="warning" icon={<AlertTriangle size={12} />}>
                Risiko KEK (LILA &lt; 23,5 cm)
              </Badge>
            </dd>
          </div>
        )}
        <div className="flex items-center justify-between py-2">
          <dt className="text-ink-2">Keluhan</dt>
          <dd className="font-medium text-ink max-w-xs text-right">
            {formValues.keluhan && formValues.keluhan.trim() !== "" ? (
              formValues.keluhan
            ) : (
              <span className="text-ink-2">-</span>
            )}
          </dd>
        </div>
      </dl>
    </div>
  );
}
