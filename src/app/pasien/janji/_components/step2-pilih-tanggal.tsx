import React from "react";
import { Edit2, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { parsePureUtcDate } from "@/lib/pregnancy";
import { BlokHubungiPraktik } from "./blok-hubungi-praktik";
import type { KetersediaanTanggalResult } from "@/lib/queries/booking";
import type { JenisJanji } from "@/lib/validation/janji";

const LABEL_JENIS: Record<JenisJanji, string> = {
  ANC: "Pemeriksaan Kehamilan (ANC)",
  IMUNISASI: "Imunisasi Anak",
  KB: "Keluarga Berencana (KB)",
  UMUM: "Pemeriksaan Umum",
};

interface Step2PilihTanggalProps {
  jenis: JenisJanji;
  ketersediaan: KetersediaanTanggalResult[];
  selectedTanggal: string;
  keluhan: string;
  noWhatsapp?: string | null;
  isPending: boolean;
  onSelectTanggal: (tgl: string) => void;
  onChangeKeluhan: (val: string) => void;
  onUbahJenis: () => void;
}

export function Step2PilihTanggal({
  jenis,
  ketersediaan,
  selectedTanggal,
  keluhan,
  noWhatsapp,
  isPending,
  onSelectTanggal,
  onChangeKeluhan,
  onUbahJenis,
}: Step2PilihTanggalProps) {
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
      if (item.daftarTunggu) return "Daftar tunggu tersedia";
      return `Sisa ${item.sisa}`;
    }
    if (item.alasanTutup?.includes("libur")) return "Libur";
    if (item.alasanTutup?.includes("tutup")) return "Tutup";
    if (item.alasanTutup?.includes("penuh") || item.sisa === 0) return "Penuh";
    return "Tutup";
  };

  return (
    <div className="space-y-5">
      {/* Ringkasan Pilihan Langkah 1 */}
      <div className="p-3.5 bg-teal-50 border border-teal-200/60 rounded-xl flex items-center justify-between gap-3">
        <div>
          <span className="text-xs font-semibold text-teal-800 uppercase tracking-wider block">
            Pemeriksaan Dipilih
          </span>
          <span className="text-sm font-semibold text-ink block mt-0.5">
            {LABEL_JENIS[jenis]}
          </span>
        </div>
        <button
          type="button"
          onClick={onUbahJenis}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-teal-800 bg-white border border-line rounded-lg hover:bg-sunken transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 cursor-pointer min-h-11"
        >
          <Edit2 size={13} aria-hidden />
          <span>Ubah</span>
        </button>
      </div>

      {/* Kapsul Tanggal */}
      <div className="space-y-2">
        <label className="text-sm font-semibold text-ink block">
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
                onClick={() => onSelectTanggal(item.tanggal)}
                className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-center transition-all min-h-14 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 cursor-pointer ${
                  disabled
                    ? "bg-sunken border-line/60 text-ink-2/50 cursor-not-allowed opacity-60"
                    : isSelected
                    ? "bg-teal-50 border-teal-700 text-teal-800 ring-2 ring-teal-700 font-semibold"
                    : "bg-card border-line text-ink hover:border-teal-700/60"
                }`}
              >
                <span className="text-xs font-medium">{hari}</span>
                <span className="text-sm font-semibold tabular-nums">{tgl}</span>
                <span
                  className={`text-xs mt-0.5 px-1.5 py-0.5 rounded-sm ${
                    disabled
                      ? "bg-line/40 text-ink-2"
                      : isSelected
                      ? "bg-teal-700 text-white font-medium"
                      : item.daftarTunggu
                      ? "bg-warning-bg text-warning font-medium"
                      : "bg-teal-100 text-teal-800"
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
          onChange={(e) => onChangeKeluhan(e.target.value)}
          placeholder="Contoh: Periksa kandungan berkala atau keluhan mual..."
          className="w-full px-3 py-2 text-sm text-ink bg-card border border-line rounded-lg placeholder:text-ink-2/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
        />
      </div>

      {/* Blok Hubungi Praktik WhatsApp */}
      <BlokHubungiPraktik noWhatsapp={noWhatsapp} />

      {/* Bar Tombol Aksi */}
      <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
        <button
          type="button"
          onClick={onUbahJenis}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-12 px-5 text-sm font-medium text-ink-2 border border-line hover:bg-sunken rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 cursor-pointer"
        >
          <ArrowLeft size={16} aria-hidden />
          <span>Kembali</span>
        </button>
        <Button
          type="submit"
          variant="primary"
          disabled={!selectedTanggal || isPending}
          className="w-full sm:flex-1 min-h-12"
        >
          {isPending ? "Mengirim Permintaan..." : "Kirim Permintaan"}
        </Button>
      </div>
    </div>
  );
}
