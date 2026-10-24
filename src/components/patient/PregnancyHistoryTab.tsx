"use client";

import React, { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  PregnancyHistoryDialog,
} from "@/components/patient/PregnancyHistoryDialog";
import {
  formatHasilKehamilan,
  formatCaraPersalinan,
  formatPenolongPersalinan,
  type HasilKehamilan,
} from "@/lib/pregnancy-history-utils";
import type { PregnancyHistoryRecordItem } from "@/app/bidan/pasien/[id]/riwayat-kehamilan/actions";
import { hitungGpa } from "@/lib/gpa";
import { GpaBadge } from "@/components/patient/GpaBadge";
import {
  Baby,
  Plus,
  Edit2,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
} from "lucide-react";
import { Pagination } from "@/components/list/Pagination";
import type { PaginasiResult } from "@/lib/paginasi";

interface PregnancyHistoryTabProps {
  patientId: string;
  patientTahunLahir?: number;
  sedangHamil?: boolean;
  initialHistories: PregnancyHistoryRecordItem[];
  paginasi?: PaginasiResult;
  shouldPaginate?: boolean;
}

export function PregnancyHistoryTab({
  patientId,
  patientTahunLahir,
  sedangHamil = false,
  initialHistories,
  paginasi,
  shouldPaginate = false,
}: PregnancyHistoryTabProps) {
  const [histories, setHistories] = useState<PregnancyHistoryRecordItem[]>(initialHistories);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedHistory, setSelectedHistory] = useState<PregnancyHistoryRecordItem | null>(null);

  const gpa =
    histories.length > 0 || sedangHamil
      ? hitungGpa(histories, sedangHamil)
      : null;

  const handleOpenAdd = () => {
    setSelectedHistory(null);
    setIsDialogOpen(true);
  };

  const handleOpenEdit = (item: PregnancyHistoryRecordItem) => {
    setSelectedHistory(item);
    setIsDialogOpen(true);
  };

  const handleDialogSuccess = (saved: PregnancyHistoryRecordItem) => {
    setHistories((prev) => {
      const exists = prev.some((h) => h.id === saved.id);
      let updated: PregnancyHistoryRecordItem[];
      if (exists) {
        updated = prev.map((h) => (h.id === saved.id ? saved : h));
      } else {
        updated = [...prev, saved];
      }
      // Urutkan tahun naik
      return updated.sort((a, b) => a.tahun - b.tahun);
    });
  };

  const renderBadgeHasil = (hasil: HasilKehamilan) => {
    if (hasil === "LAHIR_HIDUP") {
      return (
        <Badge variant="success" icon={<CheckCircle2 size={12} />}>
          {formatHasilKehamilan(hasil)}
        </Badge>
      );
    }
    if (hasil === "LAHIR_MATI") {
      return (
        <Badge variant="neutral" icon={<AlertCircle size={12} />}>
          {formatHasilKehamilan(hasil)}
        </Badge>
      );
    }
    return (
      <Badge variant="warning" icon={<AlertTriangle size={12} />}>
        {formatHasilKehamilan(hasil)}
      </Badge>
    );
  };

  return (
    <div className="space-y-4 py-2">
      {/* Header Tab & Tombol Tambah */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-2 border-b border-line">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold text-ink">
              Riwayat Kehamilan & Persalinan
            </h2>
            {gpa && <GpaBadge gpa={gpa} />}
          </div>
          <p className="text-xs sm:text-sm text-ink-2 mt-0.5">
            Catatan kehamilan, persalinan, atau keguguran masa lalu pasien
          </p>
        </div>

        <Button
          id="tambah-riwayat-kehamilan-btn"
          type="button"
          variant="primary"
          onClick={handleOpenAdd}
          className="self-start sm:self-auto"
        >
          <Plus size={16} aria-hidden />
          <span>Tambah riwayat</span>
        </Button>
      </div>

      {/* Konten Riwayat */}
      {histories.length === 0 ? (
        <EmptyState
          icon={<Baby size={28} />}
          title="Belum ada riwayat kehamilan tercatat."
          description="Klik tombol 'Tambah riwayat' untuk mencatat kehamilan atau persalinan terdahulu pasien."
        />
      ) : (
        <>
          {/* Tabel Desktop (>= 1024px) */}
          <div className="hidden lg:block bg-card border border-line rounded-lg overflow-x-auto shadow-none">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-line bg-sunken/50 text-xs font-semibold text-ink-2 uppercase tracking-wider">
                  <th scope="col" className="px-4 py-3">Tahun</th>
                  <th scope="col" className="px-4 py-3">Hasil</th>
                  <th scope="col" className="px-4 py-3">Usia Kehamilan</th>
                  <th scope="col" className="px-4 py-3">Kembar</th>
                  <th scope="col" className="px-4 py-3">Berat Lahir</th>
                  <th scope="col" className="px-4 py-3">Cara Persalinan</th>
                  <th scope="col" className="px-4 py-3">Penolong</th>
                  <th scope="col" className="px-4 py-3">Masalah</th>
                  <th scope="col" className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {histories.map((h) => (
                  <tr key={h.id} className="hover:bg-sunken/40 transition-colors">
                    <td className="px-4 py-3.5 font-bold text-ink tabular-nums">
                      {h.tahun}
                    </td>
                    <td className="px-4 py-3.5">
                      {renderBadgeHasil(h.hasil)}
                    </td>
                    <td className="px-4 py-3.5 tabular-nums text-ink">
                      {h.usiaKehamilanMinggu ? `${h.usiaKehamilanMinggu} minggu` : "—"}
                    </td>
                    <td className="px-4 py-3.5 text-ink">
                      {h.hasil === "KEGUGURAN" ? "—" : h.kembar ? "Ya" : "Tidak"}
                    </td>
                    <td className="px-4 py-3.5 tabular-nums text-ink">
                      {h.hasil === "KEGUGURAN" || !h.beratLahirGram
                        ? "—"
                        : `${h.beratLahirGram} gram`}
                    </td>
                    <td className="px-4 py-3.5 text-ink">
                      {h.hasil === "KEGUGURAN" ? "—" : formatCaraPersalinan(h.caraPersalinan)}
                    </td>
                    <td className="px-4 py-3.5 text-ink">
                      {formatPenolongPersalinan(h.penolong)}
                    </td>
                    <td className="px-4 py-3.5 text-ink-2 max-w-xs truncate">
                      {h.masalah || "—"}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(h)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800 underline underline-offset-2 p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded"
                      >
                        <Edit2 size={13} aria-hidden />
                        <span>Ubah</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Tampilan Mobile (< 1024px, Baris Kartu) */}
          <div className="lg:hidden bg-card border border-line rounded-lg divide-y divide-line overflow-hidden">
            {histories.map((h) => (
              <div key={h.id} className="p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-ink text-base tabular-nums">
                      {h.tahun}
                    </span>
                    {renderBadgeHasil(h.hasil)}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(h)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800 underline underline-offset-2 p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded"
                  >
                    <Edit2 size={13} aria-hidden />
                    <span>Ubah</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-ink-2">
                  <div>
                    <span className="block font-medium text-ink">Usia Kehamilan:</span>
                    <span>{h.usiaKehamilanMinggu ? `${h.usiaKehamilanMinggu} minggu` : "—"}</span>
                  </div>
                  <div>
                    <span className="block font-medium text-ink">Kembar:</span>
                    <span>{h.hasil === "KEGUGURAN" ? "—" : h.kembar ? "Ya" : "Tidak"}</span>
                  </div>
                  <div>
                    <span className="block font-medium text-ink">Berat Lahir:</span>
                    <span>
                      {h.hasil === "KEGUGURAN" || !h.beratLahirGram
                        ? "—"
                        : `${h.beratLahirGram} gram`}
                    </span>
                  </div>
                  <div>
                    <span className="block font-medium text-ink">Cara Persalinan:</span>
                    <span>
                      {h.hasil === "KEGUGURAN" ? "—" : formatCaraPersalinan(h.caraPersalinan)}
                    </span>
                  </div>
                  <div>
                    <span className="block font-medium text-ink">Penolong:</span>
                    <span>{formatPenolongPersalinan(h.penolong)}</span>
                  </div>
                  <div>
                    <span className="block font-medium text-ink">Masalah:</span>
                    <span className="truncate block">{h.masalah || "—"}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {shouldPaginate && paginasi && paginasi.totalHalaman > 1 && (
            <div className="pt-2">
              <Pagination
                halaman={paginasi.halaman}
                totalHalaman={paginasi.totalHalaman}
              />
            </div>
          )}
        </>
      )}

      {/* Modal Dialog Form Tambah/Ubah */}
      <PregnancyHistoryDialog
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        patientId={patientId}
        patientTahunLahir={patientTahunLahir}
        initialData={selectedHistory}
        onSuccess={handleDialogSuccess}
      />
    </div>
  );
}
