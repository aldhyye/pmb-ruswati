"use client";

import React, { useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CalendarDays,
  AlertTriangle,
  ArrowRight,
} from "lucide-react";
import type { JadwalJanjiResult, JanjiItem } from "@/lib/queries/jadwal";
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

interface TabJanjiProps {
  data: JadwalJanjiResult;
  tanggal: string;
  currentStatus: string;
  currentJenis?: string;
  hariTerdekat?: { tanggal: string; label: string } | null;
}

export function TabJanji({
  data,
  tanggal,
  currentStatus,
  currentJenis = "semua",
  hariTerdekat,
}: TabJanjiProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();

  const [actionError, setActionError] = useState<string | null>(null);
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

  const updateFilter = (key: "status" | "jenis", val: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (val === "semua") {
      params.delete(key);
    } else {
      params.set(key, val);
    }
    params.delete("page");
    router.push(`/bidan/jadwal?${params.toString()}`);
  };

  const handleKonfirmasi = (id: string) => {
    setActionError(null);
    startTransition(async () => {
      const res = await konfirmasiBookingAction(id);
      if (!res?.success && res?.error) {
        setActionError(res.error);
      }
    });
  };

  const handleSelesai = (id: string) => {
    setActionError(null);
    startTransition(async () => {
      const res = await selesaiBookingAction(id);
      if (!res?.success && res?.error) {
        setActionError(res.error);
      }
    });
  };

  const handleDialogSubmit = async (alasan: string) => {
    if (!dialogState.item) return;
    if (dialogState.type === "tolak") {
      await tolakBookingAction(dialogState.item.id, alasan);
    } else {
      await batalBookingAction(dialogState.item.id, alasan);
    }
    setDialogState({ isOpen: false, type: "tolak", item: null });
  };

  return (
    <div className="space-y-3.5">
      {/* 1. Baris Ringkasan Satu Baris & Filter Kompak */}
      <div className="bg-card border border-line rounded-xl px-3.5 py-2.5 sm:px-4 sm:py-3 flex flex-col md:flex-row md:items-center md:justify-between gap-2.5 text-xs">
        {/* Ringkasan Satu Baris */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-ink-2">
          {ringkasan.isTutup ? (
            <span className="inline-flex items-center gap-1 font-semibold text-danger bg-danger/10 px-2 py-0.5 rounded">
              <AlertTriangle size={13} aria-hidden />
              <span>Tutup: {ringkasan.alasanTutup || "Klinik tutup"}</span>
            </span>
          ) : ringkasan.isLiburMingguan ? (
            <span className="inline-flex items-center gap-1 font-semibold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
              <span>Libur Praktik: Bukan hari operasional</span>
            </span>
          ) : (
            <span className="font-medium text-ink">
              Terkonfirmasi{" "}
              <strong className="text-teal-800 font-semibold tabular-nums">
                {ringkasan.terkonfirmasi}
              </strong>{" "}
              dari {ringkasan.kuotaHarian}
            </span>
          )}

          <span>·</span>
          <span className="text-ink">
            Menunggu <strong className="tabular-nums">{ringkasan.menunggu}</strong>
          </span>
          <span>·</span>
          <span>ANC {ringkasan.anc}</span>
          <span>·</span>
          <span>Imunisasi {ringkasan.imunisasi}</span>
          <span>·</span>
          <span>KB {ringkasan.kb}</span>
          <span>·</span>
          <span>Umum {ringkasan.umum}</span>
        </div>

        {/* Filter Dropdown Kompak */}
        <div className="flex items-center gap-2 shrink-0">
          <select
            value={currentStatus}
            onChange={(e) => updateFilter("status", e.target.value)}
            aria-label="Filter status janji"
            className="h-9 px-2 text-xs bg-paper border border-line rounded-lg text-ink font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 cursor-pointer"
          >
            <option value="semua">Semua Status</option>
            <option value="menunggu">Menunggu</option>
            <option value="dikonfirmasi">Dikonfirmasi</option>
            <option value="selesai">Selesai</option>
            <option value="ditolak">Ditolak</option>
            <option value="batal">Batal</option>
          </select>

          <select
            value={currentJenis}
            onChange={(e) => updateFilter("jenis", e.target.value)}
            aria-label="Filter jenis layanan"
            className="h-9 px-2 text-xs bg-paper border border-line rounded-lg text-ink font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 cursor-pointer"
          >
            <option value="semua">Semua Jenis</option>
            <option value="anc">ANC</option>
            <option value="imunisasi">Imunisasi</option>
            <option value="kb">KB</option>
            <option value="umum">Umum</option>
          </select>
        </div>
      </div>

      {/* Pesan Galat Aksi (mis. Kuota terkonfirmasi sudah penuh) */}
      {actionError && (
        <div
          role="alert"
          className="bg-danger-bg border border-danger/30 text-danger text-xs font-medium rounded-xl px-3.5 py-2.5 flex items-center gap-2"
        >
          <AlertTriangle size={14} className="shrink-0" aria-hidden />
          <span>{actionError}</span>
        </div>
      )}

      {/* 2. Kontainer DataPanel: Dimensi Tabel Tetap */}
      <div className="bg-card border border-line rounded-xl overflow-hidden min-h-75 shadow-none">
        {data.items.length === 0 ? (
          <div className="p-8 sm:p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-teal-50 text-teal-700 flex items-center justify-center mx-auto">
              <CalendarDays size={24} aria-hidden />
            </div>
            <div>
              <h3 className="text-base font-semibold text-ink">
                Tidak ada janji di hari ini
              </h3>
              <p className="text-xs text-ink-2 mt-1 max-w-sm mx-auto">
                Belum ada permohonan atau jadwal kunjungan pasien pada tanggal yang dipilih.
              </p>
            </div>

            {hariTerdekat && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const params = new URLSearchParams(searchParams.toString());
                    params.set("tanggal", hariTerdekat.tanggal);
                    params.delete("page");
                    router.push(`/bidan/jadwal?${params.toString()}`);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-teal-700 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-xl transition-colors min-h-11 cursor-pointer"
                >
                  <span>Lihat janji terdekat ({hariTerdekat.label})</span>
                  <ArrowRight size={14} aria-hidden />
                </button>
              </div>
            )}
          </div>
        ) : (
          <div>
            <TabelJanjiDesktop
              items={data.items}
              tanggal={tanggal}
              isLampau={ringkasan.isLampau}
              onKonfirmasi={handleKonfirmasi}
              onSelesai={handleSelesai}
              onOpenDialog={(type, it) =>
                setDialogState({ isOpen: true, type, item: it })
              }
            />

            <DaftarJanjiMobile
              items={data.items}
              tanggal={tanggal}
              isLampau={ringkasan.isLampau}
              onKonfirmasi={handleKonfirmasi}
              onSelesai={handleSelesai}
              onOpenDialog={(type, it) =>
                setDialogState({ isOpen: true, type, item: it })
              }
            />
          </div>
        )}
      </div>

      {/* 3. Paginasi */}
      {data.totalPages > 1 && (
        <div className="pt-1">
          <Pagination
            halaman={data.page}
            totalHalaman={data.totalPages}
            paramName="page"
          />
        </div>
      )}

      {/* Dialog Alasan Penolakan / Pembatalan */}
      <DialogAlasanJanji
        isOpen={dialogState.isOpen}
        title={
          dialogState.type === "tolak"
            ? `Tolak Janji Temu: ${dialogState.item?.patient.nama || ""}`
            : `Batalkan Janji Temu: ${dialogState.item?.patient.nama || ""}`
        }
        description={
          dialogState.type === "tolak"
            ? "Berikan alasan penolakan janji temu. Alasan ini dapat dibaca oleh pasien di portal."
            : "Berikan alasan pembatalan janji temu. Janji yang dibatalkan tidak dapat dikembalikan."
        }
        actionLabel={dialogState.type === "tolak" ? "Tolak Booking" : "Batalkan Janji"}
        onSubmit={handleDialogSubmit}
        onClose={() => setDialogState({ isOpen: false, type: "tolak", item: null })}
      />
    </div>
  );
}
