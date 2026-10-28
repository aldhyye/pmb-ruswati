"use client";

import React from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { formatTanggalIndo } from "@/lib/format";
import { statusKedaluwarsa } from "@/lib/stok";
import { Badge } from "@/components/ui/Badge";
import { DataPanel } from "@/components/list/data-panel";
import { EmptyState } from "@/components/list/EmptyState";
import type { PaginasiResult } from "@/lib/paginasi";
import { CheckCircle2, Clock, AlertTriangle } from "lucide-react";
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
    <label className="inline-flex items-center gap-2 cursor-pointer select-none text-xs font-semibold text-ink min-h-11">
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
        <div>
          {/* Tampilan Desktop: Tabel Padat dengan Judul Kolom "Kedaluwarsa" */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-line bg-sunken/60 text-ink-2 font-medium">
                  <th scope="col" className="px-4 py-2.5">Batch & Dibuat</th>
                  <th scope="col" className="px-4 py-2.5 text-right">Sisa Stok (Awal)</th>
                  <th scope="col" className="px-4 py-2.5">Tanggal Kedaluwarsa</th>
                  <th scope="col" className="px-4 py-2.5">Kedaluwarsa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-ink">
                {batches.map((batch, idx) => {
                  const expStatus = statusKedaluwarsa(batch.kedaluwarsa);
                  const nomorUrut = (paginasi.halaman - 1) * paginasi.take + idx + 1;

                  return (
                    <tr key={batch.id} className="hover:bg-sunken/40 transition-colors">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="font-semibold text-ink uppercase tracking-wider mr-2">
                          Batch #{nomorUrut}
                        </span>
                        <span className="text-xs text-ink-2">
                          ({formatTanggalIndo(batch.createdAt)})
                        </span>
                      </td>

                      <td className="px-4 py-3 text-right whitespace-nowrap font-semibold tabular-nums">
                        <span className="text-sm text-ink">{batch.jumlahSisa}</span>{" "}
                        <span className="text-xs font-normal text-ink-2">{satuan}</span>
                        <span className="text-xs text-ink-2 font-normal ml-2">
                          (Awal: {batch.jumlahAwal})
                        </span>
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap text-xs font-medium text-ink">
                        {batch.kedaluwarsa ? (
                          formatTanggalIndo(batch.kedaluwarsa)
                        ) : (
                          <span className="text-ink-2 italic">Tanpa tanggal</span>
                        )}
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        {!batch.kedaluwarsa ? (
                          <Badge variant="neutral" icon={<Clock size={12} />}>
                            Tanpa tanggal
                          </Badge>
                        ) : expStatus === "kedaluwarsa" ? (
                          <Badge variant="danger" icon={<AlertTriangle size={12} />}>
                            Kedaluwarsa
                          </Badge>
                        ) : expStatus === "hampir" ? (
                          <Badge variant="warning" icon={<Clock size={12} />}>
                            Hampir kedaluwarsa
                          </Badge>
                        ) : (
                          <Badge variant="success" icon={<CheckCircle2 size={12} />}>
                            Belum kedaluwarsa
                          </Badge>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Tampilan HP: Baris Padat Responsif */}
          <div className="md:hidden divide-y divide-line">
            {batches.map((batch, idx) => {
              const expStatus = statusKedaluwarsa(batch.kedaluwarsa);
              const nomorUrut = (paginasi.halaman - 1) * paginasi.take + idx + 1;

              return (
                <div key={batch.id} className="p-3.5 space-y-1.5 hover:bg-sunken/20 transition-colors">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-ink uppercase tracking-wide">
                      Batch #{nomorUrut}
                    </span>
                    <span className="text-sm font-semibold text-ink tabular-nums">
                      {batch.jumlahSisa}{" "}
                      <span className="text-xs font-normal text-ink-2">{satuan}</span>
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-ink-2">
                      Kedaluwarsa:{" "}
                      <span className="font-medium text-ink">
                        {batch.kedaluwarsa ? formatTanggalIndo(batch.kedaluwarsa) : "Tanpa tanggal"}
                      </span>
                    </span>

                    <div>
                      {!batch.kedaluwarsa ? (
                        <Badge variant="neutral" icon={<Clock size={11} />}>
                          Tanpa tanggal
                        </Badge>
                      ) : expStatus === "kedaluwarsa" ? (
                        <Badge variant="danger" icon={<AlertTriangle size={11} />}>
                          Kedaluwarsa
                        </Badge>
                      ) : expStatus === "hampir" ? (
                        <Badge variant="warning" icon={<Clock size={11} />}>
                          Hampir kedaluwarsa
                        </Badge>
                      ) : (
                        <Badge variant="success" icon={<CheckCircle2 size={11} />}>
                          Belum kedaluwarsa
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </DataPanel>
  );
}
