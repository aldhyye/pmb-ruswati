import React from "react";
import Link from "next/link";
import { formatTanggalIndo } from "@/lib/format";
import { formatNomorRm } from "@/lib/nomor-rm";
import { ArrowDownLeft, ArrowUpRight, User } from "lucide-react";

interface MovementItemData {
  id: string;
  tipe: "MASUK" | "KELUAR";
  alasan: string;
  jumlah: number;
  catatan: string | null;
  createdAt: Date | string;
  recordMedicine?: {
    record?: {
      id: string;
      patientId: string;
      tanggal: Date | string;
      jenis: string;
      patient?: {
        id: string;
        nama: string;
        rmSeq?: number | null;
        nomorRm?: string | null;
      } | null;
    } | null;
  } | null;
}

interface ObatMovementHistoryProps {
  movements: MovementItemData[];
  satuan: string;
}

function formatAlasan(alasan: string): string {
  switch (alasan) {
    case "STOK_AWAL":
      return "Stok Awal";
    case "PEMBELIAN":
      return "Pembelian / Masuk";
    case "PEMAKAIAN_PASIEN":
      return "Resep Pasien";
    case "KOREKSI":
      return "Koreksi Fisik";
    case "RUSAK_KEDALUWARSA":
      return "Rusak / Kedaluwarsa";
    default:
      return alasan;
  }
}

export function ObatMovementHistory({
  movements,
  satuan,
}: ObatMovementHistoryProps) {
  return (
    <div className="bg-card border border-line rounded-lg overflow-hidden">
      <div className="p-4 border-b border-line bg-sunken/40">
        <h2 className="text-sm font-semibold text-ink">
          Riwayat Pergerakan Stok ({movements.length})
        </h2>
        <p className="text-xs text-ink-2 mt-0.5">
          Catatan mutasi stok masuk dan keluar secara kronologis.
        </p>
      </div>

      {movements.length === 0 ? (
        <div className="p-8 text-center text-sm text-ink-2">
          Belum ada riwayat pergerakan stok untuk obat ini.
        </div>
      ) : (
        <div className="divide-y divide-line">
          {movements.map((mov) => {
            const isMasuk = mov.tipe === "MASUK";
            const patient = mov.recordMedicine?.record?.patient;
            const record = mov.recordMedicine?.record;

            return (
              <div
                key={mov.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-sunken/20 transition-colors"
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                      isMasuk
                        ? "bg-success-bg text-success"
                        : "bg-danger-bg text-danger"
                    }`}
                  >
                    {isMasuk ? (
                      <ArrowDownLeft size={16} aria-hidden />
                    ) : (
                      <ArrowUpRight size={16} aria-hidden />
                    )}
                  </div>

                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-ink">
                        {formatAlasan(mov.alasan)}
                      </span>
                      <span className="text-xs text-ink-2">
                        • {formatTanggalIndo(mov.createdAt)}
                      </span>
                    </div>

                    {mov.catatan && (
                      <p className="text-xs text-ink-2 italic">
                        &quot;{mov.catatan}&quot;
                      </p>
                    )}

                    {/* Jika keluar karena pasien, tampilkan tautan ke rekam medis kunjungan pasien */}
                    {patient && record && (
                      <div className="pt-1">
                        <Link
                          href={`/bidan/pasien/${patient.id}/kunjungan/${record.id}`}
                          className="inline-flex items-center gap-1.5 text-xs text-teal-700 hover:text-teal-800 font-medium underline"
                        >
                          <User size={13} aria-hidden />
                          <span>
                            Pasien: {patient.nama} (
                            {patient.rmSeq
                              ? formatNomorRm(patient.rmSeq)
                              : patient.nomorRm || "No RM"}
                            )
                          </span>
                        </Link>
                      </div>
                    )}
                  </div>
                </div>

                <div className="text-right sm:self-center shrink-0">
                  <span
                    className={`text-base font-semibold tabular-nums ${
                      isMasuk ? "text-success" : "text-danger"
                    }`}
                  >
                    {isMasuk ? "+" : "-"}
                    {mov.jumlah}
                  </span>{" "}
                  <span className="text-xs text-ink-2">{satuan}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
