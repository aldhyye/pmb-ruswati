"use client";

import { useActionState, useState } from "react";
import { Save, AlertTriangle, CheckCircle2 } from "lucide-react";
import { simpanPengaturanAction, type ActionResult } from "../actions";
import type { ClinicSettingData } from "@/lib/queries/pengaturan";
import { parseHariBukaSet } from "@/lib/booking/aturan";

const DAFTAR_HARI = [
  { no: 1, nama: "Senin" },
  { no: 2, nama: "Selasa" },
  { no: 3, nama: "Rabu" },
  { no: 4, nama: "Kamis" },
  { no: 5, nama: "Jumat" },
  { no: 6, nama: "Sabtu" },
  { no: 7, nama: "Minggu" },
];

interface FormKuotaHariProps {
  initialSetting: ClinicSettingData;
}

export function FormKuotaHari({ initialSetting }: FormKuotaHariProps) {
  const [state, formAction, isPending] = useActionState<ActionResult, FormData>(
    simpanPengaturanAction,
    {},
  );

  const initialHariSet = parseHariBukaSet(initialSetting.hariBuka);
  const [selectedHari, setSelectedHari] = useState<number[]>(
    Array.from(initialHariSet),
  );

  const handleToggleHari = (no: number) => {
    setSelectedHari((prev) =>
      prev.includes(no) ? prev.filter((h) => h !== no) : [...prev, no].sort(),
    );
  };

  return (
    <div className="bg-card border border-line rounded-xl p-5 sm:p-6 space-y-6">
      <div>
        <h2 className="text-base font-semibold text-ink">
          Kuota & Hari Buka Praktik
        </h2>
        <p className="text-xs text-ink-2 mt-0.5">
          Atur kapasitas pasien harian, jadwal operasional mingguan, dan batas waktu booking.
        </p>
      </div>

      {state.success && (
        <div
          role="status"
          className="p-3.5 rounded-lg border border-success/40 bg-success-bg flex items-start gap-2.5 text-xs text-success"
        >
          <CheckCircle2 size={16} className="shrink-0 mt-0.5" aria-hidden />
          <div>
            <p className="font-semibold">Pengaturan berhasil disimpan.</p>
            {state.peringatan && (
              <p className="mt-1 text-ink">{state.peringatan}</p>
            )}
          </div>
        </div>
      )}

      {state.error && (
        <div
          role="alert"
          className="p-3.5 rounded-lg border border-danger/40 bg-danger-bg flex items-center gap-2 text-xs text-danger font-medium"
        >
          <AlertTriangle size={16} className="shrink-0" aria-hidden />
          <span>{state.error}</span>
        </div>
      )}

      <form action={formAction} className="space-y-5">
        {/* Kuota Harian */}
        <div>
          <label
            htmlFor="kuotaHarian"
            className="block text-xs font-semibold text-ink mb-1.5"
          >
            Kuota Pasien per Hari
          </label>
          <div className="flex items-center gap-2 max-w-xs">
            <input
              id="kuotaHarian"
              name="kuotaHarian"
              type="number"
              min={1}
              max={100}
              defaultValue={initialSetting.kuotaHarian}
              required
              className="w-full px-3 py-2 text-base sm:text-sm bg-paper border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-12 tabular-nums"
            />
            <span className="text-xs text-ink-2 shrink-0">pasien / hari</span>
          </div>
          {state.fieldErrors?.kuotaHarian && (
            <p className="text-xs text-danger mt-1">
              {state.fieldErrors.kuotaHarian[0]}
            </p>
          )}
        </div>

        {/* Hari Buka Praktik */}
        <div>
          <label className="block text-xs font-semibold text-ink mb-2">
            Hari Operasional Buka
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {DAFTAR_HARI.map((h) => {
              const isChecked = selectedHari.includes(h.no);
              return (
                <label
                  key={h.no}
                  className={`flex items-center gap-2.5 p-3 rounded-lg border cursor-pointer select-none transition-colors min-h-12 ${
                    isChecked
                      ? "bg-teal-50 border-teal-700 text-teal-800 font-medium"
                      : "bg-paper border-line text-ink hover:bg-sunken"
                  }`}
                >
                  <input
                    type="checkbox"
                    name="hariBuka"
                    value={h.no}
                    checked={isChecked}
                    onChange={() => handleToggleHari(h.no)}
                    className="w-4 h-4 text-teal-700 rounded border-line focus:ring-teal-700 cursor-pointer"
                  />
                  <span className="text-xs">{h.nama}</span>
                </label>
              );
            })}
          </div>
          {state.fieldErrors?.hariBuka && (
            <p className="text-xs text-danger mt-1">
              {state.fieldErrors.hariBuka[0]}
            </p>
          )}
        </div>

        {/* Maksimal Hari Booking ke Depan */}
        <div>
          <label
            htmlFor="maksHariBooking"
            className="block text-xs font-semibold text-ink mb-1.5"
          >
            Batas Maksimal Booking ke Depan
          </label>
          <div className="flex items-center gap-2 max-w-xs">
            <input
              id="maksHariBooking"
              name="maksHariBooking"
              type="number"
              min={1}
              max={60}
              defaultValue={initialSetting.maksHariBooking}
              required
              className="w-full px-3 py-2 text-base sm:text-sm bg-paper border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-12 tabular-nums"
            />
            <span className="text-xs text-ink-2 shrink-0">hari ke depan</span>
          </div>
          {state.fieldErrors?.maksHariBooking && (
            <p className="text-xs text-danger mt-1">
              {state.fieldErrors.maksHariBooking[0]}
            </p>
          )}
          <p className="text-[11px] text-ink-2 mt-1">
            Pasien dapat mendaftar mulai besok (H+1) hingga H+{initialSetting.maksHariBooking}.
          </p>
        </div>

        {/* Nomor WhatsApp Praktik */}
        <div>
          <label
            htmlFor="noWhatsapp"
            className="block text-xs font-semibold text-ink mb-1.5"
          >
            Nomor WhatsApp Praktik <span className="font-normal text-ink-2">(opsional)</span>
          </label>
          <div className="max-w-xs">
            <input
              id="noWhatsapp"
              name="noWhatsapp"
              type="tel"
              defaultValue={initialSetting.noWhatsapp ?? ""}
              placeholder="Contoh: 081234567890"
              className="w-full px-3 py-2 text-base sm:text-sm bg-paper border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-12 tabular-nums"
            />
          </div>
          {state.fieldErrors?.noWhatsapp && (
            <p className="text-xs text-danger mt-1">
              {state.fieldErrors.noWhatsapp[0]}
            </p>
          )}
          <p className="text-[11px] text-ink-2 mt-1">
            Format 9–14 digit. Otomatis dinormalisasi ke format 62xxxxxxxxxx.
          </p>
        </div>

        {/* Alamat Praktik */}
        <div>
          <label
            htmlFor="alamatPraktik"
            className="block text-xs font-semibold text-ink mb-1.5"
          >
            Alamat Praktik <span className="font-normal text-ink-2">(opsional)</span>
          </label>
          <div className="max-w-lg">
            <textarea
              id="alamatPraktik"
              name="alamatPraktik"
              rows={3}
              maxLength={200}
              defaultValue={initialSetting.alamatPraktik ?? ""}
              placeholder="Contoh: Jl. Raya Baturraden No. 12, Banyumas"
              className="w-full px-3 py-2 text-base sm:text-sm bg-paper border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-24 resize-y"
            />
          </div>
          {state.fieldErrors?.alamatPraktik && (
            <p className="text-xs text-danger mt-1">
              {state.fieldErrors.alamatPraktik[0]}
            </p>
          )}
          <p className="text-[11px] text-ink-2 mt-1">
            Maksimal 200 karakter.
          </p>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={isPending || selectedHari.length === 0}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-12"
          >
            <Save size={16} aria-hidden />
            <span>{isPending ? "Menyimpan..." : "Simpan Pengaturan"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
