"use client";

import { useState } from "react";
import {
  Clock,
  CheckCircle2,
  XCircle,
  Ban,
  Check,
  AlertTriangle,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Pagination } from "@/components/list/Pagination";
import { formatTanggal } from "@/lib/format";
import { parsePureUtcDate, getTodayJakartaYmd } from "@/lib/pregnancy";
import { batalkanJanjiPasienAction } from "../actions";
import type { StatusBooking } from "@/lib/booking/aturan";

export interface JanjiPasienItem {
  id: string;
  jenis?: string | null;
  tanggal: Date;
  status: StatusBooking;
  keluhan: string | null;
  alasanTolak: string | null;
}

interface DaftarJanjiPasienProps {
  items: JanjiPasienItem[];
  halaman: number;
  totalHalaman: number;
}

export function DaftarJanjiPasien({
  items,
  halaman,
  totalHalaman,
}: DaftarJanjiPasienProps) {
  const [selectedToCancel, setSelectedToCancel] = useState<JanjiPasienItem | null>(null);
  const [isPending, setIsPending] = useState(false);

  const todayStr = getTodayJakartaYmd();
  const dToday = parsePureUtcDate(todayStr);

  const renderBadge = (status: StatusBooking, alasan?: string | null) => {
    switch (status) {
      case "MENUNGGU":
        return (
          <Badge variant="warning" icon={<Clock size={12} aria-hidden />}>
            Menunggu
          </Badge>
        );
      case "DIKONFIRMASI":
        return (
          <Badge variant="success" icon={<CheckCircle2 size={12} aria-hidden />}>
            Dikonfirmasi
          </Badge>
        );
      case "DITOLAK":
        return (
          <div className="flex flex-col items-end gap-1">
            <Badge variant="danger" icon={<XCircle size={12} aria-hidden />}>
              Ditolak
            </Badge>
            {alasan && (
              <span className="text-[11px] text-danger max-w-50 text-right">
                Alasan: {alasan}
              </span>
            )}
          </div>
        );
      case "BATAL":
        return (
          <Badge variant="neutral" icon={<Ban size={12} aria-hidden />}>
            Batal
          </Badge>
        );
      case "SELESAI":
        return (
          <Badge variant="neutral" icon={<Check size={12} aria-hidden />}>
            Selesai
          </Badge>
        );
    }
  };

  const handleCancelSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedToCancel) return;

    setIsPending(true);
    const formData = new FormData();
    formData.append("appointmentId", selectedToCancel.id);

    try {
      await batalkanJanjiPasienAction(formData);
      setSelectedToCancel(null);
    } finally {
      setIsPending(false);
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-base font-semibold text-ink">Janji Saya</h2>

      {items.length === 0 ? (
        <div className="p-6 bg-card border border-line rounded-xl text-center">
          <p className="text-sm text-ink-2">Belum ada riwayat janji temu.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((janji) => {
            const dTarget = parsePureUtcDate(janji.tanggal);
            const diffDays = Math.round(
              (dTarget.getTime() - dToday.getTime()) / (24 * 60 * 60 * 1000),
            );
            const canCancel =
              (janji.status === "MENUNGGU" || janji.status === "DIKONFIRMASI") &&
              diffDays > 0;

            return (
              <div
                key={janji.id}
                className="p-4 bg-card border border-line rounded-xl space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-xs text-ink-2">Tanggal Rencana Kunjungan</p>
                      {janji.jenis && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-teal-50 text-teal-800 border border-teal-200">
                          {janji.jenis}
                        </span>
                      )}
                    </div>
                    <p className="text-base font-semibold text-ink tabular-nums mt-0.5">
                      {formatTanggal(janji.tanggal)}
                    </p>
                  </div>
                  {renderBadge(janji.status, janji.alasanTolak)}
                </div>

                {janji.keluhan && (
                  <p className="text-xs text-ink-2 pt-2 border-t border-line/60">
                    <span className="font-medium text-ink">Keluhan:</span>{" "}
                    {janji.keluhan}
                  </p>
                )}

                {canCancel && (
                  <div className="pt-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() => setSelectedToCancel(janji)}
                      className="px-3 py-1.5 text-xs font-medium text-danger border border-danger/30 hover:bg-danger-bg rounded-lg transition-colors min-h-9 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger"
                    >
                      Batalkan Janji
                    </button>
                  </div>
                )}
              </div>
            );
          })}

          <Pagination halaman={halaman} totalHalaman={totalHalaman} />
        </div>
      )}

      {/* Dialog Konfirmasi Pembatalan */}
      <Dialog
        isOpen={Boolean(selectedToCancel)}
        onClose={() => setSelectedToCancel(null)}
        title="Batalkan Janji Temu?"
        description={
          selectedToCancel
            ? `Janji temu untuk tanggal ${formatTanggal(
                selectedToCancel.tanggal,
              )} akan dibatalkan. Tindakan ini tidak dapat diurungkan.`
            : undefined
        }
      >
        <form onSubmit={handleCancelSubmit} className="space-y-4 pt-2">
          <div className="p-3 bg-warning-bg border border-warning/30 rounded-lg text-xs text-ink flex items-start gap-2.5">
            <AlertTriangle size={16} className="text-warning shrink-0 mt-0.5" />
            <span>
              Pembatalan mandiri hanya dapat dilakukan sebelum hari kunjungan (H-1).
            </span>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setSelectedToCancel(null)}
              disabled={isPending}
            >
              Kembali
            </Button>
            <Button
              type="submit"
              variant="secondary"
              className="text-danger border-danger/40 hover:bg-danger-bg"
              disabled={isPending}
            >
              {isPending ? "Membatalkan..." : "Ya, Batalkan Janji"}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
