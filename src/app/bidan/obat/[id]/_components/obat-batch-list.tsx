import React from "react";
import { formatTanggalIndo } from "@/lib/format";
import { statusKedaluwarsa } from "@/lib/stok";
import { Badge } from "@/components/ui/Badge";
import { CheckCircle2, Clock, AlertTriangle, AlertOctagon } from "lucide-react";

interface BatchItemData {
  id: string;
  kedaluwarsa: Date | string | null;
  jumlahAwal: number;
  jumlahSisa: number;
  createdAt: Date | string;
}

interface ObatBatchListProps {
  batches: BatchItemData[];
  satuan: string;
}

export function ObatBatchList({ batches, satuan }: ObatBatchListProps) {
  return (
    <div className="bg-card border border-line rounded-lg overflow-hidden">
      <div className="p-4 border-b border-line bg-sunken/40">
        <h2 className="text-sm font-semibold text-ink">
          Daftar Batch Stok ({batches.length})
        </h2>
        <p className="text-xs text-ink-2 mt-0.5">
          Urutan alokasi pengeluaran otomatis mengutamakan kedaluwarsa terdekat (FEFO).
        </p>
      </div>

      {batches.length === 0 ? (
        <div className="p-8 text-center text-sm text-ink-2">
          Belum ada batch stok untuk obat ini.
        </div>
      ) : (
        <div className="divide-y divide-line">
          {batches.map((batch, idx) => {
            const expStatus = statusKedaluwarsa(batch.kedaluwarsa);
            const isHabis = batch.jumlahSisa <= 0;

            return (
              <div
                key={batch.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-sunken/20 transition-colors"
              >
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-semibold text-ink-2 uppercase tracking-wider">
                      Batch #{idx + 1}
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
                    <p className="text-base font-semibold text-ink tabular-nums">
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
      )}
    </div>
  );
}
