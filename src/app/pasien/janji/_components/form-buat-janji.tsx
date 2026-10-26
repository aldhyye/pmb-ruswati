"use client";

import { useState } from "react";
import { useActionState } from "react";
import { CheckCircle2, AlertCircle, CalendarPlus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { parsePureUtcDate } from "@/lib/pregnancy";
import { buatJanjiPasienAction, type BookingActionState } from "../actions";
import type { KetersediaanTanggalResult } from "@/lib/queries/booking";

interface FormBuatJanjiProps {
  ketersediaan: KetersediaanTanggalResult[];
}

export function FormBuatJanji({ ketersediaan }: FormBuatJanjiProps) {
  const [selectedTanggal, setSelectedTanggal] = useState<string>("");
  const [keluhan, setKeluhan] = useState<string>("");
  const [state, formAction, isPending] = useActionState<BookingActionState, FormData>(
    buatJanjiPasienAction,
    {},
  );

  const formatKapsul = (ymdStr: string) => {
    const d = parsePureUtcDate(ymdStr);
    const hari = new Intl.DateTimeFormat("id-ID", {
      weekday: "short",
      timeZone: "UTC",
    }).format(d);
    const tgl = new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    }).format(d);
    return { hari, tgl };
  };

  const getLabelStatus = (item: KetersediaanTanggalResult) => {
    if (item.buka) {
      return `Sisa ${item.sisa}`;
    }
    if (item.alasanTutup?.includes("libur")) return "Libur";
    if (item.alasanTutup?.includes("tutup")) return "Tutup";
    if (item.alasanTutup?.includes("penuh") || item.sisa === 0) return "Penuh";
    return "Tutup";
  };

  if (state.success) {
    return (
      <div className="p-6 bg-card border border-line rounded-xl text-center space-y-4">
        <div className="w-12 h-12 bg-success-bg text-success rounded-full flex items-center justify-center mx-auto">
          <CheckCircle2 size={24} aria-hidden />
        </div>
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-ink">
            Permintaan Terkirim
          </h2>
          <p className="text-sm text-ink-2">
            Permintaan terkirim. Menunggu konfirmasi bidan.
          </p>
        </div>
        <Button
          type="button"
          variant="secondary"
          onClick={() => {
            setSelectedTanggal("");
            setKeluhan("");
            window.location.reload();
          }}
        >
          Buat Janji Lain
        </Button>
      </div>
    );
  }

  return (
    <div className="bg-card border border-line rounded-xl p-5 sm:p-6 space-y-5">
      <div>
        <h2 className="text-base font-semibold text-ink flex items-center gap-2">
          <CalendarPlus size={18} className="text-teal-700" aria-hidden />
          Buat Janji Kunjungan
        </h2>
        <p className="text-xs text-ink-2 mt-1">
          Pilih tanggal kedatangan yang tersedia mulai besok.
        </p>
      </div>

      {state.errors && state.errors.length > 0 && (
        <div
          role="alert"
          className="p-3.5 bg-danger-bg border border-danger/30 rounded-lg text-danger text-sm flex items-start gap-2.5"
        >
          <AlertCircle size={18} className="shrink-0 mt-0.5" aria-hidden />
          <div>
            {state.errors.map((err, i) => (
              <p key={i}>{err}</p>
            ))}
          </div>
        </div>
      )}

      <form action={formAction} className="space-y-5">
        <input type="hidden" name="tanggal" value={selectedTanggal} />

        {/* Kapsul Tanggal */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-ink block">
            Pilih Tanggal Kunjungan
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-h-60 overflow-y-auto p-1">
            {ketersediaan.map((item) => {
              const { hari, tgl } = formatKapsul(item.tanggal);
              const labelStatus = getLabelStatus(item);
              const isSelected = selectedTanggal === item.tanggal;
              const disabled = !item.buka;

              return (
                <button
                  key={item.tanggal}
                  type="button"
                  disabled={disabled}
                  onClick={() => setSelectedTanggal(item.tanggal)}
                  className={`flex flex-col items-center justify-center p-2.5 rounded-lg border text-center transition-all min-h-14 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 ${
                    disabled
                      ? "bg-sunken border-line/60 text-ink-2/50 cursor-not-allowed opacity-60"
                      : isSelected
                      ? "bg-teal-50 border-teal-700 text-teal-800 ring-2 ring-teal-700 font-semibold"
                      : "bg-white border-line text-ink hover:border-teal-700/60"
                  }`}
                >
                  <span className="text-xs font-medium">{hari}</span>
                  <span className="text-sm font-semibold tabular-nums">
                    {tgl}
                  </span>
                  <span
                    className={`text-[10px] mt-0.5 px-1.5 py-0.2 rounded-sm ${
                      disabled
                        ? "bg-line/40 text-ink-2"
                        : isSelected
                        ? "bg-teal-700 text-white font-medium"
                        : "bg-teal-50 text-teal-700"
                    }`}
                  >
                    {labelStatus}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Kolom Keluhan */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="keluhan"
              className="text-sm font-medium text-ink leading-tight"
            >
              Keluhan atau Keperluan (Opsional)
            </label>
            <span className="text-xs text-ink-2 tabular-nums">
              {keluhan.length}/200
            </span>
          </div>
          <textarea
            id="keluhan"
            name="keluhan"
            maxLength={200}
            rows={2}
            value={keluhan}
            onChange={(e) => setKeluhan(e.target.value)}
            placeholder="Contoh: Periksa kandungan berkala atau keluhan mual..."
            className="w-full px-3 py-2 text-sm text-ink bg-white border border-line rounded-sm placeholder:text-line-strong focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700 focus-visible:ring-offset-2"
          />
        </div>

        <Button
          type="submit"
          variant="primary"
          disabled={!selectedTanggal || isPending}
          className="w-full"
        >
          {isPending ? "Mengirim Permintaan..." : "Kirim Permintaan"}
        </Button>
      </form>
    </div>
  );
}
