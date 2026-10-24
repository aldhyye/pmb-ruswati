"use client";

import React from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { formatTanggalIndo } from "@/lib/format";
import { statusKedaluwarsa } from "@/lib/stok";
import { Badge } from "@/components/ui/Badge";
import { DataPanel } from "@/components/list/data-panel";
import { EmptyState } from "@/components/list/EmptyState";
import type { PaginasiResult } from "@/lib/paginasi";
import { CheckCircle2, Clock, AlertTriangle, AlertOctagon } from "lucide-react";
import type { ActiveChipItem } from "@/components/list/active-filter-chips";

interface BatchItemData {
  id: string;
  kedaluwarsa: Date | string | null;
  jumlahAwal: number;
  jumlahSisa: number;
  createdAt: Date | string;
}

interface BatchTabProps {
  batches: BatchItemData[];
  satuan: string;
  habis: boolean;
  paginasi: PaginasiResult;
}

export function BatchTab({
  batches,
  satuan,
  habis,
  paginasi,
}: BatchTabProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const handleToggleHabis = (checked: boolean) => {
    const params = new URLSearchParams(searchParams.toString());
    if (checked) {
      params.set("habis", "true");
    } else {
      params.delete("habis");
    }
    params.set("halBatch", "1");
    params.set("tab", "batch");
    router.push(`${pathname}?${params.toString()}`);
  };

  const activeChips: ActiveChipItem[] = habis
    ? [
        {
          key: "habis",
          label: "Termasuk batch yang sudah habis",
          onRemove: () => handleToggleHabis(false),
        },
      ]
    : [];

  const handleReset = () => {
    const params = new URLSearchParams();
    params.set("tab", "batch");
    router.push(`${pathname}?${params.toString()}`);
  };

  const actionToggle = (
    <label className="inline-flex items-center gap-2 cursor-pointer select-none text-xs font-semibold text-ink min-h-10">
      <input
        type="checkbox"
        checked={habis}
        onChange={(e) => handleToggleHabis(e.target.checked)}
        className="w-4 h-4 rounded border-line text-teal-700 focus:ring-teal-700 focus:ring-offset-2"
      />
      <span>Tampilkan batch habis</span>
    </label>
  );

  return (
    <DataPanel
      title="Persediaan Batch Fisik"
      description="Pantau tanggal kedaluwarsa dan sisa stok masing-masing batch obat"
      action={actionToggle}
      activeChips={activeChips}
      onResetAll={handleReset}
      paginasi={paginasi}
      paginasiParamName="halBatch"
      entityName="batch obat"
    >
      {batches.length === 0 ? (
        <div className="p-6">
          <EmptyState
            message="Tidak ada batch stok yang sesuai filter."
            onReset={activeChips.length > 0 ? handleReset : undefined}
          />
        </div>
      ) : (
        <div className="divide-y divide-line">
          {batches.map((batch, idx) => {
            const expStatus = statusKedaluwarsa(batch.kedaluwarsa);
            const isHabis = batch.jumlahSisa <= 0;
            const nomorUrut = (paginasi.halaman - 1) * paginasi.take + idx + 1;

            return (
              <div
                key={batch.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-sunken/20 transition-colors"
              >
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-semibold text-ink-2 uppercase tracking-wider">
                      Batch #{nomorUrut}
                    </span>
                    <span className="text-xs text-ink-2">
                      (Dibuat {formatTanggalIndo(batch.createdAt)})
                    </span>
                  </div>

                  <p className="text-sm font-medium text-ink mt-1">
                    Kedaluwarsa:{" "}
                    <span className="font-semibold">
                      {batch.kedaluwarsa
                        ? formatTanggalIndo(batch.kedaluwarsa)
                        : "Tanpa Tanggal (Prioritas Terakhir)"}
                    </span>
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4">
                  <div className="text-right">
                    <p className="text-base font-bold text-ink tabular-nums">
                      {batch.jumlahSisa}{" "}
                      <span className="text-xs font-normal text-ink-2">
                        {satuan}
                      </span>
                    </p>
                    <p className="text-xs text-ink-2">
                      Awal: {batch.jumlahAwal} {satuan}
                    </p>
                  </div>

                  <div>
                    {isHabis ? (
                      <Badge variant="neutral" icon={<AlertOctagon size={13} />}>
                        Habis
                      </Badge>
                    ) : expStatus === "kedaluwarsa" ? (
                      <Badge variant="danger" icon={<AlertTriangle size={13} />}>
                        Kedaluwarsa
                      </Badge>
                    ) : expStatus === "hampir" ? (
                      <Badge variant="warning" icon={<Clock size={13} />}>
                        Hampir exp
                      </Badge>
                    ) : (
                      <Badge variant="success" icon={<CheckCircle2 size={13} />}>
                        Aman
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </DataPanel>
  );
}
