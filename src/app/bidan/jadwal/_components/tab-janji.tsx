"use client";

import React, { useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CalendarDays,
  Clock,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";
import type { JadwalJanjiResult, JanjiItem } from "@/lib/queries/jadwal";
import { KartuJanjiItem } from "./kartu-janji-item";
import { DialogAlasanJanji } from "./dialog-alasan-janji";
import { Pagination } from "@/components/list/Pagination";
import {
  konfirmasiBookingAction,
  selesaiBookingAction,
  tolakBookingAction,
  batalBookingAction,
} from "../actions";

const STATUS_CHIPS = [
  { value: "semua", label: "Semua" },
  { value: "menunggu", label: "Menunggu" },
  { value: "dikonfirmasi", label: "Dikonfirmasi" },
  { value: "selesai", label: "Selesai" },
  { value: "ditolak", label: "Ditolak" },
  { value: "batal", label: "Batal" },
];

const JENIS_CHIPS = [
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
    setDialogState({ isOpen: false, type: "tolak", item: null });
  };

  return (
    <div className="space-y-4">
      {/* 1. Ringkasan Satu Baris: Kuota, Menunggu, Terisi, Layanan */}
      <div className="bg-card border border-line rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 font-medium">
          <span className="text-ink">
            Total Hari Ini:{" "}
            <strong className="text-teal-800 font-bold">{data.total}</strong> janji
          </span>
          <span className="text-ink-2">|</span>
          <span className="flex items-center gap-1 text-warning">
            <Clock size={13} aria-hidden />
            Menunggu: <strong>{ringkasan.menunggu}</strong>
          </span>
          <span className="text-ink-2">|</span>
          <span className="flex items-center gap-1 text-teal-700">
            <CheckCircle2 size={13} aria-hidden />
            Terisi:{" "}
            <strong>
              {ringkasan.terisi}/{ringkasan.kuotaHarian}
            </strong>
          </span>
        </div>

        {/* Agregat Jenis Pelayanan */}
        <div className="flex items-center gap-2 text-ink-2 text-[11px]">
          <span>ANC: {ringkasan.anc}</span>
          <span>•</span>
          <span>Imunisasi: {ringkasan.imunisasi}</span>
          <span>•</span>
          <span>KB: {ringkasan.kb}</span>
          <span>•</span>
          <span>Umum: {ringkasan.umum}</span>
        </div>
      </div>

      {/* 2. Chip Filter Status & Jenis */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter status janji">
          {STATUS_CHIPS.map((chip) => {
            const isActive = currentStatus === chip.value;
            return (
              <button
                key={chip.value}
                type="button"
                onClick={() => updateFilter("status", chip.value)}
                className={`px-3 py-1.5 text-xs rounded-lg font-medium transition-colors min-h-11 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 ${
                  isActive
                    ? "bg-teal-700 text-white font-semibold"
                    : "bg-paper border border-line text-ink hover:bg-sunken"
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5" role="group" aria-label="Filter jenis layanan">
          {JENIS_CHIPS.map((chip) => {
            const isActive = currentJenis === chip.value;
            return (
              <button
                key={chip.value}
                type="button"
                onClick={() => updateFilter("jenis", chip.value)}
                className={`px-2.5 py-1 text-[11px] rounded-lg font-medium transition-colors min-h-11 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 ${
                  isActive
                    ? "bg-teal-50 border border-teal-300 text-teal-800 font-semibold"
                    : "bg-paper border border-line/60 text-ink-2 hover:bg-sunken"
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Daftar Kartu Janji Temu */}
      {data.items.length === 0 ? (
        <div className="bg-card border border-line rounded-2xl p-8 text-center space-y-3">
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
        <div className="space-y-2.5">
          {data.items.map((item) => (
            <KartuJanjiItem
              key={item.id}
              item={item}
              currentTanggal={tanggal}
              onKonfirmasi={handleKonfirmasi}
              onTandaiSelesai={handleSelesai}
              onOpenDialog={(type, it) =>
                setDialogState({ isOpen: true, type, item: it })
              }
            />
          ))}

          {data.totalPages > 1 && (
            <div className="pt-3">
              <Pagination
                halaman={data.page}
                totalHalaman={data.totalPages}
                paramName="page"
              />
            </div>
          )}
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
