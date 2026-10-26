"use client";

import { useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Clock, AlertTriangle, Info } from "lucide-react";
import type { JadwalJanjiResult, JanjiItem } from "@/lib/queries/jadwal";
import { PenyeleksiTanggal } from "./penyeleksi-tanggal";
import { TabelJanjiDesktop } from "./tabel-janji-desktop";
import { DaftarJanjiMobile } from "./daftar-janji-mobile";
import { DialogAlasanJanji } from "./dialog-alasan-janji";
import { Pagination } from "@/components/list/Pagination";
import {
  konfirmasiBookingAction,
  selesaiBookingAction,
  tolakBookingAction,
  batalBookingAction,
} from "../actions";

const DAFTAR_STATUS = [
  { value: "semua", label: "Semua Status" },
  { value: "menunggu", label: "Menunggu" },
  { value: "dikonfirmasi", label: "Dikonfirmasi" },
  { value: "selesai", label: "Selesai" },
  { value: "ditolak", label: "Ditolak" },
  { value: "batal", label: "Batal" },
];

const DAFTAR_JENIS = [
  { value: "semua", label: "Semua Jenis" },
  { value: "anc", label: "ANC" },
  { value: "imunisasi", label: "Imunisasi" },
  { value: "kb", label: "KB" },
  { value: "umum", label: "Umum" },
];

interface TabJanjiProps {
  data: JadwalJanjiResult;
  tanggal: string;
  currentStatus: string;
  currentJenis?: string;
}

export function TabJanji({ data, tanggal, currentStatus, currentJenis = "semua" }: TabJanjiProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();

  const [dialogState, setDialogState] = useState<{
    isOpen: boolean;
    type: "tolak" | "batal";
    item: JanjiItem | null;
  }>({
    isOpen: false,
    type: "tolak",
    item: null,
  });

  const { ringkasan } = data;

  const handleStatusFilter = (statusVal: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (statusVal === "semua") {
      params.delete("status");
    } else {
      params.set("status", statusVal);
    }
    params.delete("page");
    router.push(`/bidan/jadwal?${params.toString()}`);
  };

  const handleJenisFilter = (jenisVal: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (jenisVal === "semua") {
      params.delete("jenis");
    } else {
      params.set("jenis", jenisVal);
    }
    params.delete("page");
    router.push(`/bidan/jadwal?${params.toString()}`);
  };

  const handleKonfirmasi = (id: string) => {
    startTransition(async () => {
      await konfirmasiBookingAction(id);
    });
  };

  const handleSelesai = (id: string) => {
    startTransition(async () => {
      await selesaiBookingAction(id);
    });
  };

  const handleDialogSubmit = async (alasan: string) => {
    if (!dialogState.item) return;
    if (dialogState.type === "tolak") {
      await tolakBookingAction(dialogState.item.id, alasan);
    } else {
      await batalBookingAction(dialogState.item.id, alasan);
    }
  };

  return (
    <div className="space-y-4">
      {/* 1. Penyeleksi Tanggal Tunggal */}
      <PenyeleksiTanggal tanggal={tanggal} />

      {/* 2. Ringkasan Satu Baris & Keterangan Khusus */}
      <div className="bg-sunken border border-line rounded-xl p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-semibold text-ink">
            Terisi {ringkasan.terisi} dari {ringkasan.kuotaHarian}
          </span>
          <span className="text-line-strong">•</span>
          <span className="text-ink-2">
            <strong className="text-teal-700">{ringkasan.menunggu}</strong> menunggu
          </span>
          <span className="text-line-strong">•</span>
          <span className="text-ink-2 font-medium">
            ANC {ringkasan.anc} · Imunisasi {ringkasan.imunisasi} · KB {ringkasan.kb} · Umum {ringkasan.umum}
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {ringkasan.isTutup && (
            <span className="inline-flex items-center gap-1 font-semibold text-danger bg-danger-bg border border-danger/30 px-2 py-0.5 rounded">
              <AlertTriangle size={13} aria-hidden />
              <span>
                Tanggal Ditutup{ringkasan.alasanTutup ? `: ${ringkasan.alasanTutup}` : ""}
              </span>
            </span>
          )}
          {ringkasan.isLiburMingguan && !ringkasan.isTutup && (
            <span className="inline-flex items-center gap-1 text-warning bg-warning-bg border border-warning/30 px-2 py-0.5 rounded font-medium">
              <Info size={13} aria-hidden />
              <span>Hari Libur Mingguan</span>
            </span>
          )}
        </div>
      </div>

      {/* 3. Toolbar Filter Status & Jenis */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <label htmlFor="filter-status-jadwal" className="text-xs font-semibold text-ink">
              Status:
            </label>
            <select
              id="filter-status-jadwal"
              value={currentStatus}
              onChange={(e) => handleStatusFilter(e.target.value)}
              className="px-3 py-1.5 text-xs bg-card border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-12"
            >
              {DAFTAR_STATUS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="filter-jenis-jadwal" className="text-xs font-semibold text-ink">
              Jenis:
            </label>
            <select
              id="filter-jenis-jadwal"
              value={currentJenis}
              onChange={(e) => handleJenisFilter(e.target.value)}
              className="px-3 py-1.5 text-xs bg-card border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-12"
            >
              {DAFTAR_JENIS.map((j) => (
                <option key={j.value} value={j.value}>
                  {j.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* 4. Tabel / Daftar Janji Temu */}
      <div className="bg-card border border-line rounded-xl overflow-hidden">
        {data.items.length === 0 ? (
          <div className="p-10 text-center flex flex-col items-center justify-center">
            <Clock size={32} className="text-ink-2/40 mb-2" aria-hidden />
            <p className="text-xs sm:text-sm font-medium text-ink">
              Tidak ada janji temu pada tanggal ini
            </p>
            <p className="text-[11px] text-ink-2 mt-0.5">
              Belum ada pasien yang mendaftar atau status tidak cocok dengan filter.
            </p>
          </div>
        ) : (
          <div>
            <TabelJanjiDesktop
              items={data.items}
              tanggal={tanggal}
              onKonfirmasi={handleKonfirmasi}
              onSelesai={handleSelesai}
              onTolak={(item) =>
                setDialogState({ isOpen: true, type: "tolak", item })
              }
              onBatal={(item) =>
                setDialogState({ isOpen: true, type: "batal", item })
              }
            />
            <DaftarJanjiMobile
              items={data.items}
              tanggal={tanggal}
              onKonfirmasi={handleKonfirmasi}
              onSelesai={handleSelesai}
              onTolak={(item) =>
                setDialogState({ isOpen: true, type: "tolak", item })
              }
              onBatal={(item) =>
                setDialogState({ isOpen: true, type: "batal", item })
              }
            />
          </div>
        )}
      </div>

      {data.totalPages > 1 && (
        <Pagination
          halaman={data.page}
          totalHalaman={data.totalPages}
          paramName="page"
        />
      )}

      {/* Dialog Alasan Tolak / Batalkan */}
      <DialogAlasanJanji
        isOpen={dialogState.isOpen}
        onClose={() => setDialogState({ isOpen: false, type: "tolak", item: null })}
        onSubmit={handleDialogSubmit}
        title={
          dialogState.type === "tolak"
            ? "Tolak Janji Temu"
            : "Batalkan Janji Temu"
        }
        description={
          dialogState.type === "tolak"
            ? `Tolak janji temu pasien ${dialogState.item?.patient.nama}? Alasan wajib diisi untuk pemberitahuan pasien.`
            : `Batalkan janji temu yang sudah dikonfirmasi untuk ${dialogState.item?.patient.nama}? Alasan wajib diisi.`
        }
        actionLabel={dialogState.type === "tolak" ? "Tolak Janji" : "Batalkan Janji"}
        isDestructive
      />
    </div>
  );
}
