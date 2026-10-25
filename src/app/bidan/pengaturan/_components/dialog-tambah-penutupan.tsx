"use client";

import { useState, useActionState } from "react";
import { AlertTriangle, AlertCircle } from "lucide-react";
import {
  tambahTanggalTutupAction,
  cekJanjiTanggalTutupAction,
  type ActionResult,
} from "../actions";

interface DialogTambahPenutupanProps {
  isOpen: boolean;
  onClose: () => void;
  minDate: string;
}

export function DialogTambahPenutupan({
  isOpen,
  onClose,
  minDate,
}: DialogTambahPenutupanProps) {
  const [selectedTanggal, setSelectedTanggal] = useState("");
  const [alasan, setAlasan] = useState("");
  const [jumlahJanji, setJumlahJanji] = useState<number | null>(null);
  const [isCheckingJanji, setIsCheckingJanji] = useState(false);

  const [addState, formAddAction, isAdding] = useActionState<ActionResult, FormData>(
    async (prev, formData) => {
      const res = await tambahTanggalTutupAction(prev, formData);
      if (res.success) {
        onClose();
        setSelectedTanggal("");
        setAlasan("");
        setJumlahJanji(null);
      }
      return res;
    },
    {},
  );

  const handleTanggalChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const tgl = e.target.value;
    setSelectedTanggal(tgl);
    if (!tgl) {
      setJumlahJanji(null);
      return;
    }
    setIsCheckingJanji(true);
    try {
      const res = await cekJanjiTanggalTutupAction(tgl);
      setJumlahJanji(res.jumlahJanji);
    } finally {
      setIsCheckingJanji(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40 backdrop-blur-[1px]">
      <div className="bg-card border border-line rounded-2xl max-w-md w-full p-5 sm:p-6 space-y-4 shadow-lg">
        <div>
          <h3 className="text-base font-semibold text-ink">
            Tambah Tanggal Tutup Praktik
          </h3>
          <p className="text-xs text-ink-2 mt-0.5">
            Pilih tanggal masa depan yang akan diliburkan.
          </p>
        </div>

        {addState.error && (
          <div
            role="alert"
            className="p-3 bg-danger-bg border border-danger/40 rounded-lg flex items-center gap-2 text-xs text-danger font-medium"
          >
            <AlertTriangle size={15} className="shrink-0" aria-hidden />
            <span>{addState.error}</span>
          </div>
        )}

        <form action={formAddAction} className="space-y-4">
          <div>
            <label
              htmlFor="tanggal"
              className="block text-xs font-semibold text-ink mb-1"
            >
              Tanggal Tutup <span className="text-danger">*</span>
            </label>
            <input
              id="tanggal"
              name="tanggal"
              type="date"
              min={minDate}
              value={selectedTanggal}
              onChange={handleTanggalChange}
              required
              className="w-full px-3 py-2 text-base sm:text-sm bg-paper border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-12 tabular-nums"
            />
          </div>

          {isCheckingJanji && (
            <p className="text-xs text-ink-2">Memeriksa janji temu terdaftar...</p>
          )}

          {jumlahJanji !== null && jumlahJanji > 0 && (
            <div
              role="alert"
              className="p-3 bg-warning-bg border border-warning/40 rounded-lg flex items-start gap-2 text-xs text-warning"
            >
              <AlertCircle size={16} className="shrink-0 mt-0.5" aria-hidden />
              <div>
                <p className="font-semibold">
                  Perhatian: Terdapat {jumlahJanji} janji temu pada tanggal ini.
                </p>
                <p className="mt-0.5 text-ink">
                  Tanggal ini akan ditandai tutup. Janji yang sudah terdaftar TIDAK dibatalkan otomatis dan akan diberi penanda di jadwal.
                </p>
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="alasan"
              className="block text-xs font-semibold text-ink mb-1"
            >
              Alasan Penutupan (opsional)
            </label>
            <input
              id="alasan"
              name="alasan"
              type="text"
              maxLength={200}
              value={alasan}
              onChange={(e) => setAlasan(e.target.value)}
              placeholder="Mis. Acara keluarga, seminar bidan, cuti tahunan"
              className="w-full px-3 py-2 text-base sm:text-sm bg-paper border border-line rounded-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-12"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-line">
            <button
              type="button"
              onClick={onClose}
              disabled={isAdding}
              className="px-4 py-2 text-xs font-medium text-ink-2 hover:bg-sunken rounded-xl min-h-12 transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isAdding || !selectedTanggal}
              className="px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-xl min-h-12 transition-colors"
            >
              {isAdding ? "Menyimpan..." : "Simpan Tanggal Tutup"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
