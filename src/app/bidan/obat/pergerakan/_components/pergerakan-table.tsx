import React from "react";
import Link from "next/link";
import { formatTanggalIndo, formatJamWib } from "@/lib/format";
import { formatNomorRm } from "@/lib/nomor-rm";
import { formatAlasanStok } from "@/lib/alasan-stok";
import type { GlobalPergerakanItem } from "@/lib/queries/pergerakan-stok";
import { Badge } from "@/components/ui/Badge";
import { ArrowDownLeft, ArrowUpRight, User } from "lucide-react";

interface PergerakanTableProps {
  items: GlobalPergerakanItem[];
}

export function PergerakanTable({ items }: PergerakanTableProps) {
  return (
    <div>
      {/* Tampilan Desktop Tabel */}
      <div className="hidden md:block overflow-x-auto border border-line rounded-lg bg-card">
        <table className="w-full text-left text-sm border-collapse">
          <thead>
            <tr className="border-b border-line bg-sunken/60 text-ink-2 font-medium text-xs">
              <th scope="col" className="px-4 py-3">Tanggal & Jam</th>
              <th scope="col" className="px-4 py-3">Obat</th>
              <th scope="col" className="px-4 py-3">Tipe & Alasan</th>
              <th scope="col" className="px-4 py-3">Batch Exp</th>
              <th scope="col" className="px-4 py-3 text-right">Jumlah</th>
              <th scope="col" className="px-4 py-3">Keterangan / Pasien</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line text-ink">
            {items.map((item) => {
              const isMasuk = item.tipe === "MASUK";
              const patient = item.recordMedicine?.record?.patient;
              const record = item.recordMedicine?.record;

              return (
                <tr key={item.id} className="hover:bg-sunken/40 transition-colors">
                  <td className="px-4 py-3 align-top whitespace-nowrap">
                    <p className="font-medium text-ink tabular-nums text-xs">
                      {formatTanggalIndo(item.createdAt)}
                    </p>
                    <p className="text-[11px] text-ink-2 tabular-nums">
                      {formatJamWib(item.createdAt)}
                    </p>
                  </td>

                  <td className="px-4 py-3 align-top">
                    <Link
                      href={`/bidan/obat/${item.medicineId}`}
                      className="font-semibold text-teal-700 hover:text-teal-800 hover:underline"
                    >
                      {item.medicine.nama}
                    </Link>
                  </td>

                  <td className="px-4 py-3 align-top whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
                      <Badge
                        variant={isMasuk ? "success" : "danger"}
                        icon={isMasuk ? <ArrowDownLeft size={12} /> : <ArrowUpRight size={12} />}
                      >
                        {item.tipe}
                      </Badge>
                      <span className="text-xs font-medium text-ink">
                        {formatAlasanStok(item.alasan)}
                      </span>
                    </div>
                  </td>

                  <td className="px-4 py-3 align-top whitespace-nowrap text-xs text-ink-2">
                    {item.batch?.kedaluwarsa
                      ? formatTanggalIndo(item.batch.kedaluwarsa)
                      : "-"}
                  </td>

                  <td className="px-4 py-3 align-top text-right whitespace-nowrap">
                    <span
                      className={`text-sm font-bold tabular-nums ${
                        isMasuk ? "text-success" : "text-danger"
                      }`}
                    >
                      {isMasuk ? `+${item.jumlah}` : `-${item.jumlah}`}{" "}
                      <span className="text-xs font-normal text-ink-2">
                        {item.medicine.satuan}
                      </span>
                    </span>
                  </td>

                  <td className="px-4 py-3 align-top text-xs text-ink-2 max-w-xs">
                    {patient && record ? (
                      <div className="space-y-0.5">
                        <Link
                          href={`/bidan/pasien/${patient.id}/kunjungan/${record.id}`}
                          className="inline-flex items-center gap-1 text-xs text-teal-700 hover:text-teal-800 font-semibold underline"
                        >
                          <User size={12} aria-hidden />
                          <span>
                            {patient.nama} (RM-{formatNomorRm(patient.rmSeq)})
                          </span>
                        </Link>
                        <p className="text-[11px] text-ink-2">
                          Kunjungan {formatTanggalIndo(record.tanggal)}
                        </p>
                      </div>
                    ) : (
                      <p className="line-clamp-2">{item.catatan || "-"}</p>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Tampilan Ponsel Ringkas */}
      <div className="md:hidden space-y-2.5">
        {items.map((item) => {
          const isMasuk = item.tipe === "MASUK";
          const patient = item.recordMedicine?.record?.patient;
          const record = item.recordMedicine?.record;

          return (
            <div
              key={item.id}
              className="bg-card border border-line rounded-lg p-3.5 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <Link
                  href={`/bidan/obat/${item.medicineId}`}
                  className="font-semibold text-sm text-ink hover:text-teal-700"
                >
                  {item.medicine.nama}
                </Link>
                <span
                  className={`text-sm font-bold tabular-nums ${
                    isMasuk ? "text-success" : "text-danger"
                  }`}
                >
                  {isMasuk ? `+${item.jumlah}` : `-${item.jumlah}`} {item.medicine.satuan}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <Badge
                  variant={isMasuk ? "success" : "danger"}
                  icon={isMasuk ? <ArrowDownLeft size={12} /> : <ArrowUpRight size={12} />}
                >
                  {item.tipe}
                </Badge>
                <span className="text-xs font-medium text-ink">
                  {formatAlasanStok(item.alasan)}
                </span>
              </div>

              <div className="text-xs text-ink-2 flex items-center justify-between">
                <span>{formatTanggalIndo(item.createdAt)} {formatJamWib(item.createdAt)}</span>
                {item.batch?.kedaluwarsa && (
                  <span>Exp: {formatTanggalIndo(item.batch.kedaluwarsa)}</span>
                )}
              </div>

              {patient && record ? (
                <div className="pt-1.5 border-t border-line">
                  <Link
                    href={`/bidan/pasien/${patient.id}/kunjungan/${record.id}`}
                    className="min-h-[44px] flex items-center gap-1.5 text-xs text-teal-700 font-semibold"
                  >
                    <User size={14} aria-hidden />
                    <span>
                      Pasien: {patient.nama} (RM-{formatNomorRm(patient.rmSeq)})
                    </span>
                  </Link>
                </div>
              ) : item.catatan ? (
                <p className="text-xs text-ink-2 italic pt-1 border-t border-line">
                  &quot;{item.catatan}&quot;
                </p>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
