"use client";

import { useState, useTransition } from "react";
import { Plus, Trash2, CalendarX } from "lucide-react";
import { formatTanggal } from "@/lib/format";
import { formatUtcToYmd } from "@/lib/pregnancy";
import { hapusTanggalTutupAction } from "../actions";
import type { PaginatedClosures } from "@/lib/queries/pengaturan";
import { Pagination } from "@/components/list/Pagination";
import { DialogTambahPenutupan } from "./dialog-tambah-penutupan";

interface PanelTanggalTutupProps {
  initialData: PaginatedClosures;
  minDate: string;
}

export function PanelTanggalTutup({
  initialData,
  minDate,
}: PanelTanggalTutupProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [isDeleting, startDeleteTransition] = useTransition();

  const handleDelete = (id: string) => {
    startDeleteTransition(async () => {
      await hapusTanggalTutupAction(id);
      setDeleteTargetId(null);
    });
  };

  return (
    <div className="bg-card border border-line rounded-xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <div>
          <h2 className="text-base font-semibold text-ink">
            Daftar Tanggal Tutup Praktik
          </h2>
          <p className="text-xs text-ink-2 mt-0.5">
            Tandai tanggal libur khusus atau penutupan sementara klinik.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsDialogOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-12"
        >
          <Plus size={16} aria-hidden />
          <span>Tambah Tanggal Tutup</span>
        </button>
      </div>

      {initialData.items.length === 0 ? (
        <div className="py-10 text-center flex flex-col items-center justify-center">
          <CalendarX size={32} className="text-ink-2/40 mb-2" aria-hidden />
          <p className="text-xs sm:text-sm font-medium text-ink">
            Tidak ada tanggal tutup mendatang
          </p>
          <p className="text-[11px] text-ink-2 mt-0.5">
            Semua jadwal praktik mengikuti hari operasional mingguan.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-line">
          {initialData.items.map((item) => {
            const ymd = formatUtcToYmd(new Date(item.tanggal));
            const tglFormatted = formatTanggal(item.tanggal);
            const isTargetDelete = deleteTargetId === item.id;

            return (
              <div
                key={item.id}
                className="py-3 sm:py-3.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-ink">
                    {tglFormatted}
                  </p>
                  <p className="text-xs text-ink-2 mt-0.5">
                    {item.alasan ? item.alasan : "Tanpa keterangan alasan"}
                  </p>
                </div>

                <div>
                  {isTargetDelete ? (
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-danger font-medium hidden sm:inline">
                        Hapus tanggal tutup ini?
                      </span>
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => handleDelete(item.id)}
                        className="px-2.5 py-1.5 text-xs font-semibold text-white bg-danger hover:bg-danger/90 rounded-lg min-h-10 transition-colors"
                      >
                        {isDeleting ? "..." : "Ya, Hapus"}
                      </button>
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => setDeleteTargetId(null)}
                        className="px-2.5 py-1.5 text-xs font-medium text-ink-2 hover:bg-sunken rounded-lg min-h-10"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setDeleteTargetId(item.id)}
                      aria-label={`Hapus penutupan tanggal ${ymd}`}
                      className="p-2 text-ink-2 hover:text-danger rounded-lg hover:bg-danger-bg transition-colors min-h-10 min-w-10 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger"
                    >
                      <Trash2 size={16} aria-hidden />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {initialData.totalPages > 1 && (
        <div className="pt-3 border-t border-line">
          <Pagination
            currentPage={initialData.page}
            totalPages={initialData.totalPages}
            totalItems={initialData.total}
            pageSize={5}
          />
        </div>
      )}

      <DialogTambahPenutupan
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        minDate={minDate}
      />
    </div>
  );
}
