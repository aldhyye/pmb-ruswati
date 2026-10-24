"use client";

import React from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { formatTanggalIndo } from "@/lib/format";
import { statusKedaluwarsa } from "@/lib/stok";
import { Badge } from "@/components/ui/Badge";
import { ResultSummary } from "@/components/list/ResultSummary";
import { Pagination } from "@/components/list/Pagination";
import { EmptyState } from "@/components/list/EmptyState";
import type { PaginasiResult } from "@/lib/paginasi";
import { CheckCircle2, Clock, AlertTriangle, AlertOctagon } from "lucide-react";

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
    router.push(`${pathname}?${params.toString()}`);
  };

  return (
    <div className="space-y-4">
      {/* Saklar Tampilkan Batch yang Sudah Habis */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-card border border-line rounded-lg">
        <div>
          <h2 className="text-sm font-semibold text-ink">
            Filter Persediaan Batch
          </h2>
          <p className="text-xs text-ink-2 mt-0.5">
            Secara bawaan hanya menampilkan batch yang masih memiliki sisa stok fisik.
          </p>
        </div>

        <label className="inline-flex items-center gap-2.5 cursor-pointer select-none text-xs font-medium text-ink min-h-[44px]">
          <input
            type="checkbox"
            checked={habis}
            onChange={(e) => handleToggleHabis(e.target.checked)}
            className="w-4 h-4 rounded border-line text-teal-700 focus:ring-teal-700 focus:ring-offset-2"
          />
          <span>Tampilkan batch yang sudah habis</span>
        </label>
      </div>

      {batches.length === 0 ? (
        <EmptyState message="Tidak ada batch stok yang sesuai filter." />
      ) : (
        <div className="space-y-3">
          <ResultSummary
            total={paginasi.total}
            dari={paginasi.dari}
            sampai={paginasi.sampai}
          />

          <div className="bg-card border border-line rounded-lg divide-y divide-line overflow-hidden">
            {batches.map((batch, idx) => {
              const expStatus = statusKedaluwarsa(batch.kedaluwarsa);
              const isHabis = batch.jumlahSisa <= 0;
              const nomorUrut = (paginasi.halaman - 1) * paginasi.ukuran + idx + 1;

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
                        <span className="text-xs font-normal text-ink-2">{satuan}</span>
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

          <Pagination
            halaman={paginasi.halaman}
            totalHalaman={paginasi.totalHalaman}
            paramName="halBatch"
          />
        </div>
      )}
    </div>
  );
}
